package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.Difficulty;

public class MouseAIFactory {
    public static MouseAIStrategy forDifficulty(Difficulty difficulty) {
        return switch (difficulty) {
            case AMATEUR -> new AmateurMouseAI();
            case EASY -> new EasyMouseAI();
            case MEDIUM -> new MediumMouseAI();
            case HARD -> new HardMouseAI();
            case LEGENDARY -> new LegendaryMouseAI(difficulty.getSearchDepth());
        };
    }
}
