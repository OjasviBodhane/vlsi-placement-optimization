import unittest

from app.services.circuit_service import _initial_floorplan_from_graph


class InitialFloorplanTests(unittest.TestCase):
    def test_cells_ports_and_connections_come_from_the_graph(self):
        graph = {
            "nodes": [
                {"id": "input:a", "label": "a", "kind": "input"},
                {"id": "input:b", "label": "b", "kind": "input"},
                {
                    "id": "gate:$and$1",
                    "label": "AND",
                    "kind": "gate",
                    "gate_type": "AND",
                },
                {"id": "output:y", "label": "y", "kind": "output"},
            ],
            "edges": [
                {"source": "input:a", "target": "gate:$and$1", "signal": "a"},
                {"source": "input:b", "target": "gate:$and$1", "signal": "b"},
                {"source": "gate:$and$1", "target": "output:y", "signal": "y"},
            ],
            "ports": [
                {"name": "a", "direction": "input", "signals": ["a"]},
                {"name": "b", "direction": "input", "signals": ["b"]},
                {"name": "y", "direction": "output", "signals": ["y"]},
            ],
        }

        result = _initial_floorplan_from_graph("circuit-1", "top", graph)

        self.assertEqual(result["circuit_id"], "circuit-1")
        self.assertEqual(result["module_name"], "top")
        self.assertEqual(
            result["blocks"],
            [
                {
                    "id": "gate:$and$1",
                    "name": "$and$1",
                    "type": "AND",
                    "x": 12,
                    "y": 12,
                    "width": 12,
                    "height": 12,
                }
            ],
        )
        self.assertEqual(
            [port["id"] for port in result["ports"]],
            ["input:a", "input:b", "output:y"],
        )
        for port in result["ports"]:
            self.assertGreaterEqual(port["x"], 0)
            self.assertGreaterEqual(port["y"], 0)
            self.assertLessEqual(port["x"], result["floorplan"]["width"])
            self.assertLessEqual(port["y"], result["floorplan"]["height"])
        self.assertEqual(result["connections"], [
            {
                "id": "connection:0",
                "source": "input:a",
                "target": "gate:$and$1",
                "signal": "a",
                "source_port": None,
                "target_port": None,
            },
            {
                "id": "connection:1",
                "source": "input:b",
                "target": "gate:$and$1",
                "signal": "b",
                "source_port": None,
                "target_port": None,
            },
            {
                "id": "connection:2",
                "source": "gate:$and$1",
                "target": "output:y",
                "signal": "y",
                "source_port": None,
                "target_port": None,
            },
        ])
        self.assertEqual(
            result["statistics"],
            {
                "total_cells": 1,
                "total_ports": 3,
                "input_port_count": 2,
                "output_port_count": 1,
                "total_connections": 3,
            },
        )

    def test_grid_is_deterministic_non_overlapping_and_inside_boundary(self):
        nodes = [
            {
                "id": f"gate:cell_{index}",
                "label": "AND",
                "kind": "gate",
                "gate_type": "AND",
            }
            for index in range(35)
        ]
        graph = {"nodes": nodes, "edges": [], "ports": []}

        first = _initial_floorplan_from_graph("circuit-2", "top", graph)
        second = _initial_floorplan_from_graph("circuit-2", "top", graph)

        self.assertEqual(first, second)
        blocks = first["blocks"]
        self.assertEqual(len({block["id"] for block in blocks}), len(blocks))
        for block in blocks:
            self.assertGreaterEqual(block["x"], 0)
            self.assertGreaterEqual(block["y"], 0)
            self.assertLessEqual(
                block["x"] + block["width"], first["floorplan"]["width"]
            )
            self.assertLessEqual(
                block["y"] + block["height"], first["floorplan"]["height"]
            )
        for index, first_block in enumerate(blocks):
            for second_block in blocks[index + 1:]:
                overlaps = (
                    first_block["x"] < second_block["x"] + second_block["width"]
                    and first_block["x"] + first_block["width"] > second_block["x"]
                    and first_block["y"] < second_block["y"] + second_block["height"]
                    and first_block["y"] + first_block["height"] > second_block["y"]
                )
                self.assertFalse(overlaps)

    def test_no_logic_cells_produces_no_fake_blocks(self):
        graph = {
            "nodes": [{"id": "input:a", "label": "a", "kind": "input"}],
            "edges": [],
            "ports": [
                {"name": "a", "direction": "input", "signals": ["a"]},
            ],
        }

        result = _initial_floorplan_from_graph("circuit-3", "wire_top", graph)

        self.assertEqual(result["blocks"], [])
        self.assertEqual(result["statistics"]["total_cells"], 0)
        self.assertEqual(result["statistics"]["total_ports"], 1)


if __name__ == "__main__":
    unittest.main()
