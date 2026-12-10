import json
import math
import re
import shutil
import subprocess
import tempfile
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import UploadFile


MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_SUFFIXES = {".bench", ".txt", ".v", ".sv"}
VERILOG_SUFFIXES = {".v", ".sv"}
UPLOAD_DIRECTORY = Path(__file__).resolve().parents[2] / "uploads"
IDENTIFIER = r"[A-Za-z0-9_$]+"
INPUT_PATTERN = re.compile(rf"^INPUT\s*\(\s*({IDENTIFIER})\s*\)$", re.IGNORECASE)
OUTPUT_PATTERN = re.compile(rf"^OUTPUT\s*\(\s*({IDENTIFIER})\s*\)$", re.IGNORECASE)
GATE_PATTERN = re.compile(
    rf"^({IDENTIFIER})\s*=\s*({IDENTIFIER})\s*\(([^()]*)\)$"
)


class CircuitValidationError(Exception):
    """The uploaded file is not an accepted circuit file."""


class CircuitStorageError(Exception):
    """The uploaded file could not be written to local storage."""


class CircuitNotFoundError(Exception):
    """The requested circuit ID is not available in this server process."""


class CircuitParseError(Exception):
    """The circuit file contains unsupported or invalid syntax."""


class CircuitSynthesisUnavailableError(Exception):
    """The Verilog synthesis executable is unavailable."""


class CircuitSynthesisTimeoutError(Exception):
    """Verilog synthesis exceeded its processing time limit."""


@dataclass
class CircuitRecord:
    circuit_id: str
    owner_id: str
    filename: str
    path: Path
    size_bytes: int
    graph: dict | None = None
    module_name: str | None = None


_circuits: dict[str, CircuitRecord] = {}


async def save_uploaded_circuit(file: UploadFile, owner_id: str) -> CircuitRecord:
    filename = Path(file.filename or "").name
    if not filename:
        raise CircuitValidationError("A filename is required.")
    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED_SUFFIXES:
        raise CircuitValidationError(
            "Unsupported file type. Upload a `.bench` file, BENCH-formatted `.txt`, or Verilog `.v`/`.sv` file."
        )

    circuit_id = str(uuid.uuid4())
    stored_suffix = ".bench" if suffix in {".bench", ".txt"} else suffix
    destination = UPLOAD_DIRECTORY / f"{circuit_id}{stored_suffix}"
    size_bytes = 0

    try:
        UPLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)
        with destination.open("wb") as saved_file:
            while chunk := await file.read(64 * 1024):
                size_bytes += len(chunk)
                if size_bytes > MAX_UPLOAD_BYTES:
                    raise CircuitValidationError(
                        "File is too large. The maximum upload size is 10 MB."
                    )
                saved_file.write(chunk)
    except CircuitValidationError:
        destination.unlink(missing_ok=True)
        raise
    except OSError as exc:
        destination.unlink(missing_ok=True)
        raise CircuitStorageError(str(exc)) from exc
    finally:
        await file.close()

    if size_bytes == 0:
        destination.unlink(missing_ok=True)
        raise CircuitValidationError("The uploaded file is empty.")

    record = CircuitRecord(
        circuit_id=circuit_id,
        owner_id=owner_id,
        filename=filename,
        path=destination,
        size_bytes=size_bytes,
    )
    _circuits[circuit_id] = record
    return record


def get_circuit(
    circuit_id: str,
    owner_id: str,
    require_graph: bool = False,
) -> CircuitRecord:
    circuit = _circuits.get(circuit_id)
    if circuit is None or circuit.owner_id != owner_id:
        raise CircuitNotFoundError(
            "Circuit not found. Upload it again; uploaded circuit IDs are kept in memory."
        )
    if require_graph and circuit.graph is None:
        raise CircuitNotFoundError(
            "Process this circuit first using the circuit graph endpoint."
        )
    return circuit


def prepare_circuit_graph(circuit_id: str, owner_id: str) -> tuple[CircuitRecord, dict]:
    circuit = get_circuit(circuit_id, owner_id)
    if circuit.path.suffix.lower() in VERILOG_SUFFIXES:
        module_name, graph = _synthesize_verilog(circuit)
        parser_name = "Yosys"
    else:
        module_name = None
        try:
            source = circuit.path.read_text(encoding="utf-8")
        except UnicodeDecodeError as exc:
            raise CircuitParseError("The circuit file must use UTF-8 text encoding.") from exc
        except OSError as exc:
            raise CircuitParseError(f"Could not read the uploaded file: {exc}") from exc
        graph = _parse_bench(source)
        parser_name = "BENCH Parser"

    circuit.module_name = module_name
    print(
        f"[{parser_name}]",
        {"circuit_id": circuit.circuit_id, "filename": circuit.filename,
         "node_count": graph["node_count"], "edge_count": graph["edge_count"]},
    )
    circuit.graph = graph
    return circuit, graph


def prepare_circuit_floorplan(circuit_id: str, owner_id: str) -> tuple[CircuitRecord, dict]:
    circuit = get_circuit(circuit_id, owner_id)
    if circuit.path.suffix.lower() not in VERILOG_SUFFIXES:
        raise CircuitParseError(
            "Initial floorplan generation currently requires a Verilog `.v` or `.sv` file."
        )

    if circuit.graph is None:
        circuit, graph = prepare_circuit_graph(circuit_id, owner_id)
    else:
        graph = circuit.graph

    if circuit.module_name is None:
        raise CircuitParseError("The processed Verilog graph has no top-level module.")

    try:
        floorplan = _initial_floorplan_from_graph(
            circuit.circuit_id,
            circuit.module_name,
            graph,
        )
    except (KeyError, TypeError, ValueError) as exc:
        raise CircuitParseError(
            f"Could not derive a floorplan from the synthesized graph: {exc}"
        ) from exc

    return circuit, floorplan


def _initial_floorplan_from_graph(
    circuit_id: str,
    module_name: str,
    graph: dict,
) -> dict:
    nodes = graph.get("nodes")
    edges = graph.get("edges")
    if not isinstance(nodes, list) or not isinstance(edges, list):
        raise ValueError("the processed circuit graph has no nodes or edges")

    cells = sorted(
        (node for node in nodes if node.get("kind") == "gate"),
        key=lambda node: node["id"],
    )
    port_nodes = [
        node for node in nodes if node.get("kind") in {"input", "output"}
    ]
    columns = math.ceil(math.sqrt(len(cells))) if cells else 0
    rows = math.ceil(len(cells) / columns) if columns else 0

    cell_width = 12
    cell_height = 12
    cell_gap = 4
    margin = 12
    pin_spacing = 6
    input_nodes = [node for node in port_nodes if node["kind"] == "input"]
    output_nodes = [node for node in port_nodes if node["kind"] == "output"]

    width = max(
        2 * margin,
        2 * margin
        + columns * cell_width
        + max(0, columns - 1) * cell_gap,
    )
    height = max(
        2 * margin,
        2 * margin
        + rows * cell_height
        + max(0, rows - 1) * cell_gap,
        2 * margin
        + max(len(input_nodes), len(output_nodes), 1) * pin_spacing,
    )

    blocks = []
    for index, cell in enumerate(cells):
        node_id = cell.get("id")
        cell_type = cell.get("gate_type") or cell.get("label")
        if not isinstance(node_id, str) or not isinstance(cell_type, str):
            raise ValueError("a synthesized cell is missing its ID or type")
        if not node_id.startswith("gate:"):
            raise ValueError("a synthesized cell has an invalid graph ID")

        x = margin + (index % columns) * (cell_width + cell_gap)
        y = margin + (index // columns) * (cell_height + cell_gap)
        blocks.append(
            {
                "id": node_id,
                "name": node_id.removeprefix("gate:"),
                "type": cell_type,
                "x": x,
                "y": y,
                "width": cell_width,
                "height": cell_height,
            }
        )

    declared_port_names = {
        (port["direction"], signal): port["name"]
        for port in graph.get("ports", [])
        for signal in port.get("signals", [])
    }
    ports = []
    for side_nodes, direction in (
        (input_nodes, "input"),
        (output_nodes, "output"),
    ):
        x = margin // 3 if direction == "input" else width - margin // 3
        for index, node in enumerate(side_nodes):
            node_id = node.get("id")
            name = node.get("label")
            if not isinstance(node_id, str) or not isinstance(name, str):
                raise ValueError("a circuit port is missing its ID or name")
            y = margin + index * pin_spacing
            port_name = declared_port_names.get((direction, name), name)
            ports.append(
                {
                    "id": node_id,
                    "name": name,
                    "port_name": port_name,
                    "direction": direction,
                    "x": x,
                    "y": y,
                }
            )
    connections = []
    for index, edge in enumerate(edges):
        if not isinstance(edge, dict):
            raise ValueError("the processed circuit graph contains an invalid edge")
        source = edge.get("source")
        target = edge.get("target")
        if not isinstance(source, str) or not isinstance(target, str):
            raise ValueError("a circuit connection is missing its source or target")
        connections.append(
            {
                "id": f"connection:{index}",
                "source": source,
                "target": target,
                "signal": edge.get("signal"),
                "source_port": edge.get("source_port"),
                "target_port": edge.get("target_port"),
            }
        )

    return {
        "circuit_id": circuit_id,
        "module_name": module_name,
        "placement_method": "deterministic_grid",
        "note": (
            "Deterministic row-major initial placement from synthesized Yosys cells; "
            "this is not an optimized physical placement."
        ),
        "floorplan": {"width": width, "height": height},
        "blocks": blocks,
        "ports": ports,
        "connections": connections,
        "statistics": {
            "total_cells": len(blocks),
            "total_ports": len(ports),
            "input_port_count": len(input_nodes),
            "output_port_count": len(output_nodes),
            "total_connections": len(connections),
        },
    }


def _synthesize_verilog(circuit: CircuitRecord) -> tuple[str, dict]:
    yosys = shutil.which("yowasp-yosys")
    if not yosys:
        raise CircuitSynthesisUnavailableError(
            "Verilog synthesis is unavailable. Install backend requirements to enable Yosys."
        )

    try:
        with tempfile.TemporaryDirectory(prefix="vlsi-yosys-") as directory:
            workdir = Path(directory)
            source_path = workdir / f"design{circuit.path.suffix.lower()}"
            json_path = workdir / "synthesized.json"
            shutil.copyfile(circuit.path, source_path)
            script = (
                f'read_verilog -sv "{source_path.name}"; '
                "hierarchy -check -auto-top; "
                "synth -flatten; "
                f'write_json "{json_path.name}"'
            )
            try:
                result = subprocess.run(
                    [yosys, "-Q", "-p", script],
                    cwd=workdir,
                    capture_output=True,
                    text=True,
                    timeout=120,
                    check=False,
                )
            except subprocess.TimeoutExpired as exc:
                raise CircuitSynthesisTimeoutError(
                    "Verilog synthesis exceeded the 120-second processing limit."
                ) from exc

            if result.returncode != 0:
                details = (result.stderr or result.stdout).strip()
                if details:
                    raise CircuitParseError(
                        "Yosys could not synthesize the uploaded Verilog: "
                        + details[-2000:]
                    )
                raise CircuitParseError(
                    "Yosys could not synthesize the uploaded Verilog. "
                    "Check its syntax and module hierarchy."
                )

            if not json_path.is_file():
                raise CircuitParseError(
                    "Yosys completed without producing a synthesized graph."
                )
            with json_path.open("r", encoding="utf-8") as synthesized_file:
                netlist = json.load(synthesized_file)
    except (OSError, json.JSONDecodeError) as exc:
        raise CircuitParseError(f"Could not read Yosys synthesis output: {exc}") from exc

    try:
        return _graph_from_yosys_json(netlist)
    except (KeyError, TypeError, ValueError) as exc:
        raise CircuitParseError(
            f"Yosys returned an unsupported synthesized netlist: {exc}"
        ) from exc


def _graph_from_yosys_json(netlist: dict) -> tuple[str, dict]:
    modules = netlist.get("modules")
    if not isinstance(modules, dict) or not modules:
        raise ValueError("the synthesis output contains no modules")

    top_modules = [
        (module_name, module)
        for module_name, module in modules.items()
        if _is_yosys_true(module.get("attributes", {}).get("top"))
    ]
    if len(top_modules) != 1:
        raise ValueError("the top-level module could not be determined")

    module_name, module = top_modules[0]
    ports = module.get("ports", {})
    cells = module.get("cells", {})
    graph_ports = [
        {
            "name": port_name,
            "direction": port["direction"],
            "width": len(port["bits"]),
            "signals": [
                _port_bit_label(port_name, port, index, len(port["bits"]))
                for index in range(len(port["bits"]))
            ],
        }
        for port_name, port in ports.items()
        if port["direction"] in {"input", "output"}
    ]
    nodes: list[dict] = []
    edges: list[dict] = []
    inputs: list[str] = []
    outputs: list[str] = []
    input_node_by_bit: dict[int, tuple[str, str]] = {}
    driver_by_bit: dict[int, tuple[str, str]] = {}
    constant_node_by_bit: dict[str, str] = {}
    port_bits = {
        bit
        for port in ports.values()
        for bit in port.get("bits", [])
        if isinstance(bit, int)
    }
    signal_name_by_bit: dict[int, str] = {}
    internal_signals: list[str] = []

    for signal_name, signal in module.get("netnames", {}).items():
        bits = signal.get("bits", [])
        if _is_yosys_true(signal.get("hide_name", 0)):
            continue
        for index, bit in enumerate(bits):
            if not isinstance(bit, int):
                continue
            label = _port_bit_label(signal_name, signal, index, len(bits))
            current_label = signal_name_by_bit.get(bit)
            if current_label is None or (
                current_label.startswith("$") and not label.startswith("$")
            ):
                signal_name_by_bit[bit] = label
            if bit not in port_bits:
                internal_signals.append(label)
    internal_signals = list(dict.fromkeys(internal_signals))

    for port_name, port in ports.items():
        if port["direction"] != "input":
            continue
        bits = port["bits"]
        for index, bit in enumerate(bits):
            if not isinstance(bit, int):
                continue
            label = _port_bit_label(port_name, port, index, len(bits))
            node_id = f"input:{label}"
            nodes.append({"id": node_id, "label": label, "kind": "input"})
            inputs.append(node_id)
            input_node_by_bit[bit] = (node_id, port_name)

    cell_nodes: dict[str, dict] = {}
    for cell_name, cell in cells.items():
        node_id = f"gate:{cell_name}"
        cell_type = _display_yosys_cell_type(cell["type"])
        cell_nodes[cell_name] = cell
        nodes.append(
            {"id": node_id, "label": cell_type, "kind": "gate", "gate_type": cell_type}
        )
        for port_name, direction in cell.get("port_directions", {}).items():
            if direction == "output":
                for bit in cell.get("connections", {}).get(port_name, []):
                    if isinstance(bit, int):
                        driver_by_bit[bit] = (node_id, port_name)

    def source_node_for_bit(bit: int | str) -> tuple[str, str | None]:
        if isinstance(bit, int):
            source = driver_by_bit.get(bit) or input_node_by_bit.get(bit)
            if source is None:
                raise ValueError(f"signal bit {bit} has no input or gate driver")
            return source

        constant = str(bit).lower()
        if constant not in constant_node_by_bit:
            node_id = f"constant:{constant}"
            constant_node_by_bit[constant] = node_id
            nodes.append(
                {"id": node_id, "label": constant.upper(), "kind": "constant"}
            )
        return constant_node_by_bit[constant], None

    def add_connection(
        bit: int | str,
        target_id: str,
        target_port: str,
    ) -> None:
        source_id, source_port = source_node_for_bit(bit)
        edge = {
            "source": source_id,
            "target": target_id,
            "target_port": target_port,
        }
        if source_port:
            edge["source_port"] = source_port
        signal_name = (
            signal_name_by_bit.get(bit)
            if isinstance(bit, int)
            else f"1'b{str(bit).lower()}"
        )
        if signal_name:
            edge["signal"] = signal_name
        edges.append(edge)

    for cell_name, cell in cell_nodes.items():
        target_id = f"gate:{cell_name}"
        for port_name, direction in cell.get("port_directions", {}).items():
            if direction != "input":
                continue
            for bit in cell.get("connections", {}).get(port_name, []):
                add_connection(bit, target_id, port_name)

    for port_name, port in ports.items():
        if port["direction"] != "output":
            continue
        bits = port["bits"]
        for index, bit in enumerate(bits):
            label = _port_bit_label(port_name, port, index, len(bits))
            node_id = f"output:{label}"
            nodes.append({"id": node_id, "label": label, "kind": "output"})
            outputs.append(node_id)
            add_connection(bit, node_id, port_name)

    if not nodes:
        raise ValueError("the top-level module contains no graph nodes")

    graph = {
        "nodes": nodes,
        "edges": edges,
        "inputs": inputs,
        "outputs": outputs,
        "node_count": len(nodes),
        "edge_count": len(edges),
        "ports": graph_ports,
        "internal_signals": internal_signals,
        "statistics": _graph_statistics(
            nodes, edges, inputs, outputs, internal_signals, graph_ports
        ),
    }
    return module_name, graph


def _graph_statistics(
    nodes: list[dict],
    edges: list[dict],
    inputs: list[str],
    outputs: list[str],
    internal_signals: list[str],
    ports: list[dict],
) -> dict:
    return {
        "input_count": sum(port["direction"] == "input" for port in ports),
        "output_count": sum(port["direction"] == "output" for port in ports),
        "input_bit_count": len(inputs),
        "output_bit_count": len(outputs),
        "gate_count": sum(node["kind"] == "gate" for node in nodes),
        "edge_count": len(edges),
        "signal_count": len(internal_signals),
    }


def _is_yosys_true(value: object) -> bool:
    if value is True or value == 1:
        return True
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in {"true", "1"}:
            return True
        if normalized and set(normalized) <= {"0", "1"}:
            return int(normalized, 2) != 0
    return False


def _yosys_integer(value: object) -> int:
    if isinstance(value, int):
        return value
    normalized = str(value).strip().lower()
    if normalized and set(normalized) <= {"0", "1"}:
        return int(normalized, 2)
    return int(normalized, 0)


def _port_bit_index(port: dict, index: int, width: int) -> int:
    offset = _yosys_integer(port.get("offset", 0))
    upto = _is_yosys_true(port.get("upto", 0))
    return offset + index if upto else offset + width - 1 - index


def _port_bit_label(port_name: str, port: dict, index: int, width: int) -> str:
    if width == 1:
        return port_name
    return f"{port_name}[{_port_bit_index(port, index, width)}]"


def _display_yosys_cell_type(cell_type: str) -> str:
    display_type = cell_type.lstrip("$")
    if display_type.startswith("_"):
        display_type = display_type.strip("_")
    return display_type.upper()


def _parse_bench(source: str) -> dict:
    inputs: list[str] = []
    outputs: list[str] = []
    gates: list[dict] = []

    for line_number, raw_line in enumerate(source.splitlines(), start=1):
        line = raw_line.split("#", 1)[0].strip()
        if not line:
            continue

        input_match = INPUT_PATTERN.fullmatch(line)
        output_match = OUTPUT_PATTERN.fullmatch(line)
        gate_match = GATE_PATTERN.fullmatch(line)
        if input_match:
            inputs.append(input_match.group(1))
        elif output_match:
            outputs.append(output_match.group(1))
        elif gate_match:
            gate_inputs = [
                value.strip()
                for value in gate_match.group(3).split(",")
                if value.strip()
            ]
            gates.append(
                {
                    "id": gate_match.group(1),
                    "gate_type": gate_match.group(2).upper(),
                    "inputs": gate_inputs,
                }
            )
        else:
            raise CircuitParseError(
                f"Unsupported BENCH syntax on line {line_number}: {line}"
            )

    if not inputs and not gates:
        raise CircuitParseError("The BENCH file does not define any inputs or gates.")
    if not outputs:
        raise CircuitParseError("The BENCH file must declare at least one OUTPUT.")

    node_ids = set(inputs)
    if len(node_ids) != len(inputs):
        raise CircuitParseError("The BENCH file declares a primary input more than once.")
    if len(set(outputs)) != len(outputs):
        raise CircuitParseError("The BENCH file declares an output more than once.")

    nodes = [{"id": name, "kind": "input"} for name in inputs]
    edges = []
    for gate in gates:
        gate_id = gate["id"]
        if gate_id in node_ids:
            raise CircuitParseError(f"Net `{gate_id}` is defined more than once.")
        node_ids.add(gate_id)
        nodes.append(
            {"id": gate_id, "kind": "gate", "gate_type": gate["gate_type"]}
        )
        for source_id in gate["inputs"]:
            edges.append({"source": source_id, "target": gate_id})

    for edge in edges:
        if edge["source"] not in node_ids:
            raise CircuitParseError(
                f"Gate `{edge['target']}` uses undefined net `{edge['source']}`."
            )
    for output in outputs:
        if output not in node_ids:
            raise CircuitParseError(f"Output `{output}` is not defined by an input or gate.")

    internal_signals = [
        gate["id"] for gate in gates if gate["id"] not in outputs
    ]
    graph_ports = [
        {"name": name, "direction": "input", "width": 1, "signals": [name]}
        for name in inputs
    ] + [
        {"name": name, "direction": "output", "width": 1, "signals": [name]}
        for name in outputs
    ]
    return {
        "nodes": nodes,
        "edges": edges,
        "inputs": inputs,
        "outputs": outputs,
        "node_count": len(nodes),
        "edge_count": len(edges),
        "ports": graph_ports,
        "internal_signals": internal_signals,
        "statistics": _graph_statistics(
            nodes, edges, inputs, outputs, internal_signals, graph_ports
        ),
    }
