# PostgreSQL and Flyway

Use Java 21, Maven and Docker. Start with an empty database. V1 creates the schema on the first application startup. It does not import, modify or delete H2 files.

## Local development

Set these variables in the same shell that runs Compose and Spring Boot. Generate the local password once and keep it in a password manager. Reuse it for the same PostgreSQL volume.

```sh
export SPRING_DATASOURCE_URL='jdbc:postgresql://127.0.0.1:5433/trapthemouse'
export SPRING_DATASOURCE_USERNAME='trapthemouse'
export SPRING_DATASOURCE_PASSWORD="$(openssl rand -hex 24)"
docker compose up -d --wait postgres
mvn spring-boot:run
```

Compose binds PostgreSQL 18 to loopback only. The named volume retains its original credentials across restarts. Use `docker compose down` to stop it without removing the volume. Supply deployment values through the environment and keep credentials out of version control.

Flyway runs before Hibernate validates the mappings. The database user needs permission to create tables in the target schema. Leave V1 unchanged once deployed and use a new versioned migration for subsequent changes. Check the applied version in another shell with the same environment.

```sh
docker compose exec postgres psql -U "$SPRING_DATASOURCE_USERNAME" -d trapthemouse \
  -c 'SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank;'
```

Expect one successful V1 entry on a fresh install and no additional entry after a restart.

## Identity and gameplay checks

- Keep the existing Clerk issuer and publishable key settings. Use a single trusted issuer per database. The verified token subject is the profile primary key. Require distinct Clerk users for Google, Facebook, Discord and Email in deployment. Linked methods with the same subject share a profile. No provider name or email supplied by the browser is an identity key.
- In staging, sign in through each method and verify four distinct subjects and independent scores, streaks and badges. Use disposable guest records to verify the discard warning. No guest results transfer to a new account.
- Check the Rules tables, play a practice match and reload. AI points and difficulty records should persist independently of PvP. A normal Legendary loss at zero stays at zero. A signed-in forfeit can leave a negative rating. The 1953 DMZ badge is derived from that balance and the forfeit count.
- Check the daily attempt limit across a UTC day boundary. Calendar days use DATE and event instants use TIMESTAMPTZ. Every third consecutive daily win restores up to 100 negative PvP points, stopping at zero.

## Automated checks

Run `mvn clean test` with Docker running. Testcontainers creates an isolated PostgreSQL 18 instance. The tests exercise Flyway, schema validation, database constraints, profile isolation, daily rewards and scoring. No local Compose database is required for tests.
