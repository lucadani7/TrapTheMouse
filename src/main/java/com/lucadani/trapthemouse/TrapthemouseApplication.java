package com.lucadani.trapthemouse;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TrapthemouseApplication {

    public static void main(String[] args) {
        SpringApplication.run(TrapthemouseApplication.class, args);
    }

}
