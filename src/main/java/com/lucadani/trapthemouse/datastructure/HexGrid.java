package com.lucadani.trapthemouse.datastructure;

import com.lucadani.trapthemouse.model.HexCoord;
import org.jspecify.annotations.NonNull;

import java.util.*;
import java.util.function.BiFunction;
import java.util.function.Predicate;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;

public class HexGrid<T> implements Iterable<HexCell<T>> {
    private final int rows;
    private final int cols;
    private final List<T> data;
    private final List<List<HexCoord>> precomputedNeighbors;

    public HexGrid(int size, T defaultValue) {
        this(size, size, defaultValue);
    }

    public HexGrid(int rows, int cols, T defaultValue) {
        if (rows <= 0 || cols <= 0) {
            throw new IllegalArgumentException("Grid dimensions must be strictly positive.");
        }
        this.rows = rows;
        this.cols = cols;
        this.data = new ArrayList<>(Collections.nCopies(rows * cols, defaultValue));
        this.precomputedNeighbors = buildNeighborTable();
    }

    public HexGrid(int rows, int cols, BiFunction<Integer, Integer, T> initializer) {
        this(rows, cols, (T) null);
        Objects.requireNonNull(initializer);
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                set(r, c, initializer.apply(r, c));
            }
        }
    }

    private HexGrid(HexGrid<T> source) {
        this.rows = source.rows;
        this.cols = source.cols;
        this.data = new ArrayList<>(source.data);
        this.precomputedNeighbors = source.precomputedNeighbors;
    }

    private List<List<HexCoord>> buildNeighborTable() {
        List<List<HexCoord>> table = new ArrayList<>(rows * cols);
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                List<HexCoord> list = new ArrayList<>(6);
                for (HexDirection dir : HexDirection.values()) {
                    int[] offset = dir.offsetForRow(r);
                    int nr = r + offset[0];
                    int nc = c + offset[1];
                    if (isValid(nr, nc)) {
                        list.add(new HexCoord(nr, nc));
                    }
                }
                table.add(List.copyOf(list));
            }
        }
        return List.copyOf(table);
    }

    public T get(int row, int col) {
        checkBounds(row, col);
        return data.get(toIndex(row, col));
    }

    public T get(HexCoord coord) {
        Objects.requireNonNull(coord);
        return get(coord.row(), coord.col());
    }

    public void set(int row, int col, T value) {
        checkBounds(row, col);
        data.set(toIndex(row, col), value);
    }

    public void set(HexCoord coord, T value) {
        Objects.requireNonNull(coord);
        set(coord.row(), coord.col(), value);
    }

    public void fill(T value) {
        Collections.fill(data, value);
    }

    public boolean isValid(int row, int col) {
        return row >= 0 && row < rows && col >= 0 && col < cols;
    }

    public boolean isValid(HexCoord coord) {
        return coord != null && isValid(coord.row(), coord.col());
    }

    public boolean isBoundary(int row, int col) {
        checkBounds(row, col);
        return row == 0 || row == rows - 1 || col == 0 || col == cols - 1;
    }

    public boolean isBoundary(HexCoord coord) {
        return isBoundary(coord.row(), coord.col());
    }

    public Optional<HexCoord> neighbor(HexCoord coord, HexDirection direction) {
        checkBounds(coord.row(), coord.col());
        int[] offset = direction.offsetForRow(coord.row());
        int nr = coord.row() + offset[0];
        int nc = coord.col() + offset[1];
        return isValid(nr, nc) ? Optional.of(new HexCoord(nr, nc)) : Optional.empty();
    }

    public List<HexCoord> neighbors(int row, int col) {
        checkBounds(row, col);
        return precomputedNeighbors.get(toIndex(row, col));
    }

    public List<HexCoord> neighbors(HexCoord coord) {
        return neighbors(coord.row(), coord.col());
    }

    public List<HexCoord> matchingNeighbors(HexCoord coord, Predicate<T> predicate) {
        List<HexCoord> result = new ArrayList<>(6);
        for (HexCoord n : neighbors(coord)) {
            if (predicate.test(get(n))) {
                result.add(n);
            }
        }
        return result;
    }

    public int hexDistance(HexCoord a, HexCoord b) {
        checkBounds(a.row(), a.col());
        checkBounds(b.row(), b.col());

        int aq = a.col() - (a.row() - (a.row() & 1)) / 2;
        int ar = a.row();
        int as = -aq - ar;

        int bq = b.col() - (b.row() - (b.row() & 1)) / 2;
        int br = b.row();
        int bs = -bq - br;

        return (Math.abs(aq - bq) + Math.abs(ar - br) + Math.abs(as - bs)) / 2;
    }

    public int rows() {
        return rows;
    }

    public int cols() {
        return cols;
    }

    public int size() {
        return data.size();
    }

    public HexGrid<T> copy() {
        return new HexGrid<>(this);
    }

    public Stream<HexCell<T>> stream() {
        return StreamSupport.stream(spliterator(), false);
    }

    @Override
    @NonNull
    public Iterator<HexCell<T>> iterator() {
        return new Iterator<>() {
            private int index = 0;

            @Override
            public boolean hasNext() {
                return index < data.size();
            }

            @Override
            public HexCell<T> next() {
                if (!hasNext()) throw new NoSuchElementException();
                int r = index / cols;
                int c = index % cols;
                return new HexCell<>(new HexCoord(r, c), data.get(index++));
            }
        };
    }

    private int toIndex(int row, int col) {
        return row * cols + col;
    }

    private void checkBounds(int row, int col) {
        if (!isValid(row, col)) {
            throw new IndexOutOfBoundsException(String.format("Invalid row %d, col %d for grid of size %d x %d", row, col, rows, cols));
        }
    }
}
