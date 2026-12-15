package com.lucadani.trapthemouse.datastructure;

import com.lucadani.trapthemouse.model.HexCoord;

public record HexCell<T>(HexCoord coord, T value) {}
