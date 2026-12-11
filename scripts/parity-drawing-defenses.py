"""Verify the review fixtures against pinned Syzygy data using python-chess."""
import json
from pathlib import Path
import tempfile
from urllib.request import urlretrieve

import chess
import chess.syzygy


def main():
    root = Path(__file__).resolve().parents[1]
    lessons = json.loads(
        (root / "packages/review-engine/src/drawing-defenses.json").read_text()
    )
    source = (
        "https://raw.githubusercontent.com/niklasf/python-chess/"
        "0ae24c0791c05276a67fa1f54b8170f051168ce3/data/syzygy/regular"
    )
    with tempfile.TemporaryDirectory() as directory:
        for material in ("KPvK", "KQvK"):
            urlretrieve(f"{source}/{material}.rtbw", Path(directory) / f"{material}.rtbw")
        with chess.syzygy.open_tablebase(directory) as tablebase:
            for position, lesson in lessons.items():
                root = chess.Board(f"{position} 1")
                assert root.is_valid() and tablebase.probe_wdl(root) == 0, position
                draws, losses = lesson["draws"], lesson["losses"]
                assert len(draws) == 2 and lesson["preferred"][0] in draws, position
                legal = {move.uci() for move in root.legal_moves}
                assert legal == draws.keys() | losses.keys(), position
                assert not (draws.keys() & losses.keys()), position

                defense = root.copy()
                for move in lesson["preferred"]:
                    defense.push_uci(move)
                    assert tablebase.probe_wdl(defense) == 0, (position, move)

                for move in sorted(legal):
                    board = root.copy()
                    san = board.san(chess.Move.from_uci(move))
                    board.push_uci(move)
                    expected = 0 if move in draws else -2
                    assert -tablebase.probe_wdl(board) == expected, (position, move)
                    line = []
                    for reply in losses.get(move, []):
                        actor = board.turn
                        line.append(board.san(chess.Move.from_uci(reply)))
                        board.push_uci(reply)
                        # Every ply preserves White's win.
                        assert tablebase.probe_wdl(board) == (2 if not actor else -2), (
                            position, move, reply
                        )
                    print(f"{position} | {san:4} | {expected:2} | {' '.join(line)}")


if __name__ == "__main__":
    main()
