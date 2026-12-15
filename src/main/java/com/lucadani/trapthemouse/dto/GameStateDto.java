package com.lucadani.trapthemouse.dto;

import com.lucadani.trapthemouse.domain.GameMode;
import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;

import java.util.List;

public record GameStateDto(String gameId, GameMode mode, PlayerRole currentTurn, boolean readyToStart, int boardSize, Difficulty difficulty, GameStatus status, HexCoord mousePos, HexCoord lastMouseMove, int movesCount, List<CellDto> cells) {
    public static GameStateDto from(String gameId, GameMode mode, PlayerRole currentTurn, boolean readyToStart, HexBoard board, Difficulty difficulty, GameStatus status, HexCoord lastMouseMove, int movesCount) {
        List<CellDto> cellDtos = board.getGrid().stream().map(c -> new CellDto(c.coord().row(), c.coord().col(), c.value())).toList();
        return new GameStateDto(gameId, mode, currentTurn, readyToStart, board.getSize(), difficulty, status, board.getMousePos(), lastMouseMove, movesCount, cellDtos);
    }
}
