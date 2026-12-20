CREATE TABLE player_profiles (
  clerk_user_id varchar(128) PRIMARY KEY CHECK (btrim(clerk_user_id) <> ''),
  display_name varchar(100) NOT NULL,
  avatar_url varchar(512),
  current_streak integer NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  best_streak integer NOT NULL DEFAULT 0 CHECK (best_streak >= current_streak),
  -- Ordinary losses stop at zero. A negative rating records outstanding DMZ recovery.
  pvp_rating integer NOT NULL DEFAULT 0,
  ai_score integer NOT NULL DEFAULT 0 CHECK (ai_score >= 0),
  pvp_played integer NOT NULL DEFAULT 0 CHECK (pvp_played >= 0),
  pvp_wins integer NOT NULL DEFAULT 0 CHECK (pvp_wins BETWEEN 0 AND pvp_played),
  dmz_forfeit_count integer NOT NULL DEFAULT 0 CHECK (dmz_forfeit_count >= 0),
  daily_puzzle_streak integer NOT NULL DEFAULT 0 CHECK (daily_puzzle_streak >= 0),
  best_daily_puzzle_streak integer NOT NULL DEFAULT 0 CHECK (best_daily_puzzle_streak >= daily_puzzle_streak),
  last_daily_attempted_date date,
  last_daily_solved_date date,
  last_daily_solved_moves integer CHECK (last_daily_solved_moves >= 0),
  last_daily_solved_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT negative_rating_requires_forfeit CHECK (pvp_rating >= 0 OR dmz_forfeit_count > 0)
);

CREATE TABLE player_difficulty_stats (
  clerk_user_id varchar(128) NOT NULL REFERENCES player_profiles (clerk_user_id) ON DELETE CASCADE,
  difficulty varchar(255) NOT NULL CHECK (difficulty IN ('AMATEUR', 'EASY', 'MEDIUM', 'HARD', 'LEGENDARY')),
  played integer NOT NULL DEFAULT 0 CHECK (played >= 0),
  won integer NOT NULL DEFAULT 0 CHECK (won BETWEEN 0 AND played),
  best_moves integer CHECK (best_moves >= 0),
  PRIMARY KEY (clerk_user_id, difficulty)
);
