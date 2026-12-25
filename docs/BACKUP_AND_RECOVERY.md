# Backup and recovery

No backup automation or recovery objective is configured. For local development, PostgreSQL and MinIO data live in named Docker volumes. Before removing volumes, export any needed test data. A production system needs encrypted database backups, object-store versioning/replication, key recovery, retention rules, tested restore procedures, and documented RPO/RTO.
