package com.lucadani.trapthemouse.dto;

import com.lucadani.trapthemouse.model.CellState;

public record CellDto(int row, int col, CellState state) {}
