import React from 'react';
import type CellDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/CellDto';
import type HexCoord from 'Frontend/generated/com/lucadani/trapthemouse/model/HexCoord';
import CellState from 'Frontend/generated/com/lucadani/trapthemouse/model/CellState';
import PlayerRole from 'Frontend/generated/com/lucadani/trapthemouse/domain/PlayerRole';

interface HexBoardGridProps {
  boardSize: number;
  cells: CellDto[];
  mousePos: HexCoord;
  lastMouseMove?: HexCoord;
  canInteract: boolean;
  playerRole: PlayerRole;
  onCellClick: (row: number, col: number) => void;
}

const HEX_RADIUS = 24;
const HEX_WIDTH = Math.sqrt(3) * HEX_RADIUS;
const HEX_HEIGHT = 2 * HEX_RADIUS;
const VERT_SPACING = HEX_HEIGHT * 0.75;

function getHexPoints(cx: number, cy: number, radius: number): string {
  const points: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angleDeg = 60 * i - 30;
    const angleRad = (Math.PI / 180) * angleDeg;
    const x = cx + radius * Math.cos(angleRad);
    const y = cy + radius * Math.sin(angleRad);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return points.join(' ');
}

export const HexBoardGrid: React.FC<HexBoardGridProps> = ({
  boardSize,
  cells,
  mousePos,
  lastMouseMove,
  canInteract,
  playerRole,
  onCellClick,
}) => {
  const padding = HEX_RADIUS + 8;
  const svgWidth = boardSize * HEX_WIDTH + HEX_WIDTH * 0.5 + padding * 2;
  const svgHeight = (boardSize - 1) * VERT_SPACING + HEX_HEIGHT + padding * 2;

  return (
    <div className="flex items-center justify-center overflow-auto rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-2xl">
      <svg
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="max-w-full h-auto select-none"
      >
        {cells.map((cell) => {
          const isOddRow = (cell.row & 1) === 1;
          const cx = padding + cell.col * HEX_WIDTH + (isOddRow ? HEX_WIDTH / 2 : 0) + HEX_WIDTH / 2;
          const cy = padding + cell.row * VERT_SPACING + HEX_RADIUS;

          const isMouse = cell.row === mousePos.row && cell.col === mousePos.col;
          const isWall = cell.state === CellState.WALL;
          const isEmpty = cell.state === CellState.EMPTY;
          const isLastMove =
            lastMouseMove !== undefined &&
            cell.row === lastMouseMove.row &&
            cell.col === lastMouseMove.col;

          const isClickable = canInteract && isEmpty;

          let fillClass = 'fill-emerald-950/70 stroke-emerald-700/60';
          if (isWall) {
            fillClass = 'fill-amber-600 stroke-amber-400';
          } else if (isMouse) {
            fillClass = 'fill-rose-600 stroke-rose-300';
          } else if (isLastMove) {
            fillClass = 'fill-emerald-900/90 stroke-rose-400/80';
          } else if (isClickable) {
            fillClass =
              playerRole === PlayerRole.TRAPPER
                ? 'fill-emerald-950/70 stroke-emerald-700/60 hover:fill-amber-500/40 hover:stroke-amber-300 cursor-pointer'
                : 'fill-emerald-950/70 stroke-emerald-700/60 hover:fill-rose-500/40 hover:stroke-rose-300 cursor-pointer';
          }

          return (
            <g
              key={`${cell.row}-${cell.col}`}
              onClick={() => isClickable && onCellClick(cell.row, cell.col)}
              className="transition-colors duration-150"
            >
              <polygon
                points={getHexPoints(cx, cy, HEX_RADIUS - 1.5)}
                strokeWidth={2}
                className={`${fillClass} transition-all duration-150`}
              />
              {isMouse && (
                <text
                  x={cx}
                  y={cy + 6}
                  textAnchor="middle"
                  className="text-lg pointer-events-none select-none"
                >
                  🐭
                </text>
              )}
              {isWall && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={5}
                  className="fill-amber-200/70 pointer-events-none"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
