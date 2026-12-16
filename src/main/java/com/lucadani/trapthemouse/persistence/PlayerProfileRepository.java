package com.lucadani.trapthemouse.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PlayerProfileRepository extends JpaRepository<PlayerProfileEntity, String> {
}
