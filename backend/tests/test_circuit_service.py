import unittest

from app.services.circuit_service import _graph_from_yosys_json, _parse_bench


class BenchParserTests(unittest.TestCase):
    def test_numeric_net_names_generate_their_actual_connectivity(self):
        graph = _parse_bench(
            "INPUT(1)\n"
            "INPUT(2)\n"
            "3 = NAND(1,2)\n"
            "OUTPUT(3)\n"
        )

        self.assertEqual(
            graph["nodes"],
            [
                {"id": "1", "kind": "input"},
                {"id": "2", "kind": "input"},
                {"id": "3", "kind": "gate", "gate_type": "NAND"},
            ],
        )
        self.assertEqual(
            graph["edges"],
            [
                {"source": "1", "target": "3"},
                {"source": "2", "target": "3"},
            ],
        )
        self.assertEqual(graph["outputs"], ["3"])

    def test_named_net_names_remain_supported(self):
        graph = _parse_bench(
            "INPUT(a)\n"
            "INPUT(b)\n"
            "n1 = XOR(a,b)\n"
            "OUTPUT(n1)\n"
        )

        self.assertEqual(graph["node_count"], 3)
        self.assertEqual(graph["edge_count"], 2)
        self.assertEqual(graph["edges"][0], {"source": "a", "target": "n1"})

    def test_synthesized_verilog_graph_preserves_ports_cells_and_constants(self):
        module_name, graph = _graph_from_yosys_json(
            {
                "modules": {
                    "top": {
                        "attributes": {"top": "00000000000000000000000000000001"},
                        "ports": {
                            "a": {"direction": "input", "bits": [2]},
                            "b": {"direction": "input", "bits": [3]},
                            "y": {"direction": "output", "bits": [6]},
                        },
                        "netnames": {
                            "a": {"hide_name": 0, "bits": [2]},
                            "b": {"hide_name": 0, "bits": [3]},
                            "n1": {"hide_name": 0, "bits": [5]},
                            "y": {"hide_name": 0, "bits": [6]},
                        },
                        "cells": {
                            "$and$1": {
                                "type": "$_AND_",
                                "port_directions": {
                                    "A": "input",
                                    "B": "input",
                                    "Y": "output",
                                },
                                "connections": {
                                    "A": [2],
                                    "B": [3],
                                    "Y": [5],
                                },
                            },
                            "$or$2": {
                                "type": "$_OR_",
                                "port_directions": {
                                    "A": "input",
                                    "B": "input",
                                    "Y": "output",
                                },
                                "connections": {
                                    "A": [5],
                                    "B": ["0"],
                                    "Y": [6],
                                },
                            },
                        },
                    }
                }
            }
        )

        self.assertEqual(module_name, "top")
        self.assertEqual(graph["inputs"], ["input:a", "input:b"])
        self.assertEqual(graph["outputs"], ["output:y"])
        self.assertEqual(
            graph["ports"],
            [
                {"name": "a", "direction": "input", "width": 1, "signals": ["a"]},
                {"name": "b", "direction": "input", "width": 1, "signals": ["b"]},
                {"name": "y", "direction": "output", "width": 1, "signals": ["y"]},
            ],
        )
        self.assertIn(
            {"id": "gate:$and$1", "label": "AND", "kind": "gate", "gate_type": "AND"},
            graph["nodes"],
        )
        self.assertIn(
            {"id": "constant:0", "label": "0", "kind": "constant"},
            graph["nodes"],
        )
        self.assertEqual(graph["internal_signals"], ["n1"])
        self.assertEqual(
            graph["statistics"],
            {
                "input_count": 2,
                "output_count": 1,
                "input_bit_count": 2,
                "output_bit_count": 1,
                "gate_count": 2,
                "edge_count": 5,
                "signal_count": 1,
            },
        )
        self.assertEqual(
            graph["edges"],
            [
                {
                    "source": "input:a",
                    "target": "gate:$and$1",
                    "target_port": "A",
                    "source_port": "a",
                    "signal": "a",
                },
                {
                    "source": "input:b",
                    "target": "gate:$and$1",
                    "target_port": "B",
                    "source_port": "b",
                    "signal": "b",
                },
                {
                    "source": "gate:$and$1",
                    "target": "gate:$or$2",
                    "target_port": "A",
                    "source_port": "Y",
                    "signal": "n1",
                },
                {
                    "source": "constant:0",
                    "target": "gate:$or$2",
                    "target_port": "B",
                    "signal": "1'b0",
                },
                {
                    "source": "gate:$or$2",
                    "target": "output:y",
                    "target_port": "y",
                    "source_port": "Y",
                    "signal": "y",
                },
            ],
        )


if __name__ == "__main__":
    unittest.main()
