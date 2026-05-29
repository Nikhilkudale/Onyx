-- Administrative multiple database setup script for MySQL initial docker load
CREATE DATABASE IF NOT EXISTS `onyx_user_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `onyx_catalog_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `onyx_order_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON `onyx_user_db`.* TO 'root'@'%';
GRANT ALL PRIVILEGES ON `onyx_catalog_db`.* TO 'root'@'%';
GRANT ALL PRIVILEGES ON `onyx_order_db`.* TO 'root'@'%';

FLUSH PRIVILEGES;
