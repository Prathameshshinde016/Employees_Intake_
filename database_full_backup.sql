-- MySQL dump 10.13  Distrib 8.0.36, for Win64 (x86_64)
--
-- Host: localhost    Database: employee_intake_test
-- ------------------------------------------------------
-- Server version	8.0.36

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `employee_intake_test`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `employee_intake_test` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `employee_intake_test`;

--
-- Table structure for table `application_links`
--

DROP TABLE IF EXISTS `application_links`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `application_links` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `token` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `is_multi_use` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_by` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token` (`token`),
  KEY `idx_application_links_token` (`token`),
  KEY `idx_application_links_status` (`status`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `application_links`
--

LOCK TABLES `application_links` WRITE;
/*!40000 ALTER TABLE `application_links` DISABLE KEYS */;
INSERT INTO `application_links` (`id`, `token`, `title`, `status`, `is_multi_use`, `created_at`, `expires_at`, `created_by`) VALUES (1,'w1mHncTwg6Kj5EeQcnyIxdbKpoJIbqWjPmH8xbfyUB4','Tech Mahindra - Hinjewadi IT Park Security & Facility Drive','active',1,'2026-10-19 04:41:20',NULL,'recruiter_pune_techm'),(2,'AmzBhiwandi2026X9qLkM8vNpQrStUvWxYzAbCdEfG','Amazon Fulfillment Center - Bhiwandi Logistics Hub','active',1,'2026-10-24 04:41:20',NULL,'amazon_vendor_ops'),(3,'TcsSahyadri2026M1kL3oP5qR7sT9uV2wX4yZ6aBcD','Tata Consultancy Services - Sahyadri Park Facility Team','active',1,'2026-10-29 04:41:20',NULL,'tcs_campus_hr'),(4,'FkpBangalore2026B2dF4hJ6lL8nPrTvXzAbCdEfG','Flipkart Logistics - Bangalore Delivery & Fleet Operations','active',1,'2026-10-31 04:41:20',NULL,'flipkart_recruitment'),(5,'AplChennai2026C3eG5iK7mO9qSuWvYzA1b2c3d4E','Apollo Hospitals Chennai - Healthcare Support & Sanitation','active',1,'2026-11-03 04:41:20',NULL,'apollo_facilities_hr'),(6,'ZmtHyderabad2026D4fH6jL8nP0rTvXzB2c3d4e5F','Zomato & Blinkit Fleet - Hyderabad Quick Commerce Operations','active',1,'2026-11-06 04:41:20',NULL,'hyperlocal_talent'),(7,'DmrDelhi2026E5gI7kM9oQ1sUwYzA3b4c5d6e7G8h','Delhi Metro Rail Facilities - Maintenance & Support Staff','active',1,'2026-11-08 04:41:20',NULL,'dmrc_contractor_hr'),(8,'RelRetailSingle2026F6hJ8lN0pR2tVxZb4c5d6e','Reliance Retail Smart Bazaar - Store Operations (Single Candidate)','active',0,'2026-11-13 04:41:20',NULL,'reliance_retail_hr'),(9,'ervEGg-ZMMKjbnNoXGCGwL_n5zWa-mNAhGqM6tIHk0o','Session for Amazon Fulfillment Center - Bhiwandi Logistics Hub','active',0,'2026-10-27 12:41:20',NULL,'candidate_qr_scan'),(10,'7rGSHzRlCcCm5_NehjXZB69tB-3KJa7rq7qbw0OhtW4','Session for Flipkart Logistics - Bangalore Delivery & Fleet Operations','active',0,'2026-11-01 10:41:20',NULL,'candidate_qr_scan'),(11,'1FdCKIwI7p5bTvV5CzgbkgGgotH3F2ti6Cer8Mv2Enc','Session for Delhi Metro Rail Facilities - Maintenance & Support Staff','active',0,'2026-11-09 08:41:20',NULL,'candidate_qr_scan'),(12,'jvJUjF_w1ios0eZE6BZRh_UyAMiwJDhSTnOJ9TvaCAs','Session for Apollo Hospitals Chennai - Healthcare Support & Sanitation','active',0,'2026-11-04 06:41:20',NULL,'candidate_qr_scan'),(13,'KFvS8M-VVR1crHrKlGBczo1JO3HLcTbqfpn22FvdXd8','Session for Tech Mahindra - Hinjewadi IT Park Security & Facility Drive','active',0,'2026-10-21 04:41:20',NULL,'candidate_qr_scan'),(14,'lm_VA6_EYrlplYhvjl-oEYiMMW45OUs6bDuf8yqqsyA','Session for Zomato & Blinkit Fleet - Hyderabad Quick Commerce Operations','active',0,'2026-11-07 02:41:20',NULL,'candidate_qr_scan'),(15,'ZJ9-DBd3jrIW8H1vW5nVXLJOTutLBJj-FBpnBMaM2lo','Session for Tech Mahindra - Hinjewadi IT Park Security & Facility Drive','active',0,'2026-11-15 00:41:20',NULL,'candidate_qr_scan'),(16,'P5EjhpE6uREAcgU1-hytm9OlPON-JE6NdKO5kGePatg','Session for Delhi Metro Rail Facilities - Maintenance & Support Staff','active',0,'2026-11-13 22:41:20',NULL,'candidate_qr_scan'),(17,'tGx5Wy94Bvu2_KTikXKxCRDhAgOq-No2ROaJTXmUbXU','Session for Apollo Hospitals Chennai - Healthcare Support & Sanitation','active',0,'2026-11-15 20:41:20',NULL,'candidate_qr_scan'),(18,'yN7hXSaiexMxmZBeIHSprRIeFFoTzZtVE8epC972PNI','Session for Flipkart Logistics - Bangalore Delivery & Fleet Operations','active',0,'2026-11-15 18:41:20',NULL,'candidate_qr_scan'),(19,'gh3PnLaIvBMpLS69oZUHR4hj8QCWiX7koJGop89q2GQ','Session for Amazon Fulfillment Center - Bhiwandi Logistics Hub','active',0,'2026-11-14 16:41:20',NULL,'candidate_qr_scan'),(20,'V5prNHbw55rWKCSB199jOdiNDhkHstXxDhlk6bpJdW4','Session for Tata Consultancy Services - Sahyadri Park Facility Team','active',0,'2026-11-14 14:41:20',NULL,'candidate_qr_scan');
/*!40000 ALTER TABLE `application_links` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `candidate_address`
--

DROP TABLE IF EXISTS `candidate_address`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `candidate_address` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `application_id` bigint NOT NULL,
  `present_address` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `current_pincode` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `state` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `permanent_address` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `permanent_same_as_present` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `application_id` (`application_id`),
  KEY `idx_candidate_address_app` (`application_id`),
  CONSTRAINT `fk_caddr_application` FOREIGN KEY (`application_id`) REFERENCES `candidate_applications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `candidate_address`
--

LOCK TABLES `candidate_address` WRITE;
/*!40000 ALTER TABLE `candidate_address` DISABLE KEYS */;
INSERT INTO `candidate_address` (`id`, `application_id`, `present_address`, `current_pincode`, `city`, `state`, `permanent_address`, `permanent_same_as_present`, `created_at`, `updated_at`) VALUES (1,1,'Flat 302, Sai Shraddha Heights, Viman Nagar','411014','Pune','Maharashtra','Flat 302, Sai Shraddha Heights, Viman Nagar',1,'2026-10-25 04:41:20','2026-10-25 05:06:20'),(2,2,'No. 14, 2nd Main Road, R.A. Puram','600028','Chennai','Tamil Nadu','No. 14, 2nd Main Road, R.A. Puram',1,'2026-11-04 02:41:20','2026-11-04 03:06:20'),(3,3,'H-42, Batla House, Jamia Nagar, Okhla','110025','New Delhi','Delhi','Vill. Rampur, PO Kotdwar, Pauri Garhwal, Uttarakhand - 246149',0,'2026-11-09 00:41:20','2026-11-09 01:06:20'),(4,4,'House 12-2-417, Murad Nagar, Mehdipatnam','500008','Hyderabad','Telangana','House 12-2-417, Murad Nagar, Mehdipatnam',1,'2026-11-06 22:41:20','2026-11-06 23:06:20'),(5,5,'Block B-4, Jadavpur University Staff Colony','700032','Kolkata','West Bengal','Block B-4, Jadavpur University Staff Colony',1,'2026-10-29 20:41:20','2026-10-29 21:06:20'),(6,6,'34/1, 5th Cross, Whitefield Main Road','560066','Bengaluru','Karnataka','34/1, 5th Cross, Whitefield Main Road',1,'2026-10-31 18:41:20','2026-10-31 19:06:20'),(7,7,'21, Vijay Nagar Scheme No. 54','452010','Indore','Madhya Pradesh','21, Vijay Nagar Scheme No. 54',1,'2026-10-26 16:41:20','2026-10-26 17:06:20'),(8,8,'B-12, Shivalik Residency, Satellite','380015','Ahmedabad','Gujarat','B-12, Shivalik Residency, Satellite',1,'2026-11-13 14:41:20','2026-11-13 15:06:20'),(9,9,'Room 10, Ramabai Ambedkar Nagar, Naupada','400601','Thane','Maharashtra','At Post Sangamner, Taluka Sangamner, Dist Ahmednagar - 422605',0,'2026-10-27 12:41:20','2026-10-27 13:06:20'),(10,10,'12, Infantry Road, Shivaji Nagar','560001','Bengaluru','Karnataka','12, Infantry Road, Shivaji Nagar',1,'2026-11-01 10:41:20','2026-11-01 11:06:20'),(11,11,'D-58, Sector 22, Noida','201301','Noida','Uttar Pradesh','Village Kanda, Tehsil Srinagar, Pauri Garhwal - 246174',0,'2026-11-09 08:41:20','2026-11-09 09:06:20'),(12,12,'88, Trichy Road, Ramanathapuram','641018','Coimbatore','Tamil Nadu','88, Trichy Road, Ramanathapuram',1,'2026-11-04 06:41:20','2026-11-04 07:06:20'),(13,13,'Flat 15, Anand Complex, Kothrud','411038','Pune','Maharashtra','Flat 15, Anand Complex, Kothrud',1,'2026-10-21 04:41:20','2026-10-21 05:06:20'),(14,14,'House 4-3-112, Market Street','500003','Secunderabad','Telangana','House 4-3-112, Market Street',1,'2026-11-07 02:41:20','2026-11-07 03:06:20'),(15,15,'Plot 45, Dharampeth Extension','440010','Nagpur','Maharashtra','Plot 45, Dharampeth Extension',1,'2026-11-15 00:41:20','2026-11-15 00:41:20'),(16,16,'House 114, Jacobpura, Old Railway Road','122001','Gurugram','Haryana','House 114, Jacobpura, Old Railway Road',1,'2026-11-13 22:41:20','2026-11-13 22:41:20'),(17,17,'5, West Masi Street','625001','Madurai','Tamil Nadu','5, West Masi Street',1,'2026-11-15 20:41:20','2026-11-15 20:41:20'),(18,19,'A-304, Suryam Complex, Varachha','395003','Surat','Gujarat','A-304, Suryam Complex, Varachha',1,'2026-11-14 16:41:20','2026-11-14 16:41:20'),(19,20,'18/2, Dobson Road','711101','Howrah','West Bengal','18/2, Dobson Road',1,'2026-11-14 14:41:20','2026-11-14 14:41:20');
/*!40000 ALTER TABLE `candidate_address` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `candidate_applications`
--

DROP TABLE IF EXISTS `candidate_applications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `candidate_applications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `application_link_id` bigint NOT NULL,
  `parent_link_id` bigint DEFAULT NULL,
  `selected_language` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'en',
  `current_step` int NOT NULL DEFAULT '1',
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `reference_number` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `submitted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `application_link_id` (`application_link_id`),
  UNIQUE KEY `reference_number` (`reference_number`),
  KEY `idx_candidate_applications_link` (`application_link_id`),
  KEY `idx_candidate_applications_status` (`status`),
  KEY `idx_candidate_app_parent_link` (`parent_link_id`),
  CONSTRAINT `fk_ca_application_link` FOREIGN KEY (`application_link_id`) REFERENCES `application_links` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_candidate_app_parent_link` FOREIGN KEY (`parent_link_id`) REFERENCES `application_links` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `candidate_applications`
--

LOCK TABLES `candidate_applications` WRITE;
/*!40000 ALTER TABLE `candidate_applications` DISABLE KEYS */;
INSERT INTO `candidate_applications` (`id`, `application_link_id`, `parent_link_id`, `selected_language`, `current_step`, `status`, `reference_number`, `created_at`, `updated_at`, `submitted_at`) VALUES (1,1,NULL,'mr',5,'submitted','APP-E412A801','2026-10-25 04:41:20','2026-10-25 05:06:20','2026-10-25 05:06:20'),(2,5,NULL,'ta',5,'submitted','APP-B903C122','2026-11-04 02:41:20','2026-11-04 03:06:20','2026-11-04 03:06:20'),(3,7,NULL,'hi',5,'submitted','APP-A741D509','2026-11-09 00:41:20','2026-11-09 01:06:20','2026-11-09 01:06:20'),(4,6,NULL,'te',5,'submitted','APP-C284E733','2026-11-06 22:41:20','2026-11-06 23:06:20','2026-11-06 23:06:20'),(5,3,NULL,'bn',5,'submitted','APP-F615A394','2026-10-29 20:41:20','2026-10-29 21:06:20','2026-10-29 21:06:20'),(6,4,NULL,'kn',5,'submitted','APP-D839F112','2026-10-31 18:41:20','2026-10-31 19:06:20','2026-10-31 19:06:20'),(7,2,NULL,'hi',5,'submitted','APP-1A58E290','2026-10-26 16:41:20','2026-10-26 17:06:20','2026-10-26 17:06:20'),(8,8,NULL,'gu',5,'submitted','APP-9B47C881','2026-11-13 14:41:20','2026-11-13 15:06:20','2026-11-13 15:06:20'),(9,9,2,'mr',5,'submitted','APP-3D19F477','2026-10-27 12:41:20','2026-10-27 13:06:20','2026-10-27 13:06:20'),(10,10,4,'en',5,'submitted','APP-5E82B140','2026-11-01 10:41:20','2026-11-01 11:06:20','2026-11-01 11:06:20'),(11,11,7,'hi',5,'submitted','APP-7C91D328','2026-11-09 08:41:20','2026-11-09 09:06:20','2026-11-09 09:06:20'),(12,12,5,'ta',5,'submitted','APP-2F30A915','2026-11-04 06:41:20','2026-11-04 07:06:20','2026-11-04 07:06:20'),(13,13,1,'mr',5,'submitted','APP-6A74C402','2026-10-21 04:41:20','2026-10-21 05:06:20','2026-10-21 05:06:20'),(14,14,6,'te',5,'submitted','APP-8B23E561','2026-11-07 02:41:20','2026-11-07 03:06:20','2026-11-07 03:06:20'),(15,15,1,'mr',4,'draft',NULL,'2026-11-15 00:41:20','2026-11-15 00:41:20',NULL),(16,16,7,'hi',3,'draft',NULL,'2026-11-13 22:41:20','2026-11-13 22:41:20',NULL),(17,17,5,'ta',2,'draft',NULL,'2026-11-15 20:41:20','2026-11-15 20:41:20',NULL),(18,18,4,'kn',1,'draft',NULL,'2026-11-15 18:41:20','2026-11-15 18:41:20',NULL),(19,19,2,'gu',4,'draft',NULL,'2026-11-14 16:41:20','2026-11-14 16:41:20',NULL),(20,20,3,'bn',3,'draft',NULL,'2026-11-14 14:41:20','2026-11-14 14:41:20',NULL);
/*!40000 ALTER TABLE `candidate_applications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `candidate_document_readiness`
--

DROP TABLE IF EXISTS `candidate_document_readiness`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `candidate_document_readiness` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `application_id` bigint NOT NULL,
  `has_pan_card` tinyint(1) DEFAULT NULL,
  `has_active_bank_account` tinyint(1) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `application_id` (`application_id`),
  KEY `idx_candidate_doc_app` (`application_id`),
  CONSTRAINT `fk_cdr_application` FOREIGN KEY (`application_id`) REFERENCES `candidate_applications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `candidate_document_readiness`
--

LOCK TABLES `candidate_document_readiness` WRITE;
/*!40000 ALTER TABLE `candidate_document_readiness` DISABLE KEYS */;
INSERT INTO `candidate_document_readiness` (`id`, `application_id`, `has_pan_card`, `has_active_bank_account`, `created_at`, `updated_at`) VALUES (1,1,1,1,'2026-10-25 04:41:20','2026-10-25 05:06:20'),(2,2,1,1,'2026-11-04 02:41:20','2026-11-04 03:06:20'),(3,3,1,1,'2026-11-09 00:41:20','2026-11-09 01:06:20'),(4,4,1,1,'2026-11-06 22:41:20','2026-11-06 23:06:20'),(5,5,1,1,'2026-10-29 20:41:20','2026-10-29 21:06:20'),(6,6,1,1,'2026-10-31 18:41:20','2026-10-31 19:06:20'),(7,7,1,1,'2026-10-26 16:41:20','2026-10-26 17:06:20'),(8,8,1,1,'2026-11-13 14:41:20','2026-11-13 15:06:20'),(9,9,1,0,'2026-10-27 12:41:20','2026-10-27 13:06:20'),(10,10,1,1,'2026-11-01 10:41:20','2026-11-01 11:06:20'),(11,11,0,1,'2026-11-09 08:41:20','2026-11-09 09:06:20'),(12,12,1,1,'2026-11-04 06:41:20','2026-11-04 07:06:20'),(13,13,1,1,'2026-10-21 04:41:20','2026-10-21 05:06:20'),(14,14,0,0,'2026-11-07 02:41:20','2026-11-07 03:06:20'),(15,15,1,1,'2026-11-15 00:41:20','2026-11-15 00:41:20'),(16,16,1,1,'2026-11-13 22:41:20','2026-11-13 22:41:20'),(17,19,1,0,'2026-11-14 16:41:20','2026-11-14 16:41:20'),(18,20,1,1,'2026-11-14 14:41:20','2026-11-14 14:41:20');
/*!40000 ALTER TABLE `candidate_document_readiness` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `candidate_job_preferences`
--

DROP TABLE IF EXISTS `candidate_job_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `candidate_job_preferences` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `application_id` bigint NOT NULL,
  `job_role` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_app_job_role` (`application_id`,`job_role`),
  KEY `idx_cjp_application_id` (`application_id`),
  CONSTRAINT `fk_cjp_application` FOREIGN KEY (`application_id`) REFERENCES `candidate_applications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `candidate_job_preferences`
--

LOCK TABLES `candidate_job_preferences` WRITE;
/*!40000 ALTER TABLE `candidate_job_preferences` DISABLE KEYS */;
INSERT INTO `candidate_job_preferences` (`id`, `application_id`, `job_role`, `created_at`) VALUES (1,1,'SECURITY_GUARD','2026-10-25 04:41:20'),(2,1,'WAREHOUSE_GENERAL_HELPER','2026-10-25 04:41:20'),(3,2,'CLEANING_HOUSEKEEPING','2026-11-04 02:41:20'),(4,2,'SANITARY_WORKER','2026-11-04 02:41:20'),(5,3,'DRIVER','2026-11-09 00:41:20'),(6,4,'DRIVER','2026-11-06 22:41:20'),(7,4,'WAREHOUSE_GENERAL_HELPER','2026-11-06 22:41:20'),(8,5,'OTHER','2026-10-29 20:41:20'),(9,6,'WAREHOUSE_GENERAL_HELPER','2026-10-31 18:41:20'),(10,7,'CLEANING_HOUSEKEEPING','2026-10-26 16:41:20'),(11,8,'WAREHOUSE_GENERAL_HELPER','2026-11-13 14:41:20'),(12,8,'OTHER','2026-11-13 14:41:20'),(13,9,'SANITARY_WORKER','2026-10-27 12:41:20'),(14,10,'SECURITY_GUARD','2026-11-01 10:41:20'),(15,11,'SECURITY_GUARD','2026-11-09 08:41:20'),(16,11,'DRIVER','2026-11-09 08:41:20'),(17,12,'CLEANING_HOUSEKEEPING','2026-11-04 06:41:20'),(18,13,'WAREHOUSE_GENERAL_HELPER','2026-10-21 04:41:20'),(19,14,'OTHER','2026-11-07 02:41:20'),(20,15,'CLEANING_HOUSEKEEPING','2026-11-15 00:41:20'),(21,19,'OTHER','2026-11-14 16:41:20');
/*!40000 ALTER TABLE `candidate_job_preferences` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `candidate_personal`
--

DROP TABLE IF EXISTS `candidate_personal`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `candidate_personal` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `application_id` bigint NOT NULL,
  `full_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mobile_number` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `gender` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `profile_photo_path` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `selfie_verification_status` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `application_id` (`application_id`),
  UNIQUE KEY `mobile_number` (`mobile_number`),
  KEY `idx_candidate_personal_app` (`application_id`),
  CONSTRAINT `fk_cp_application` FOREIGN KEY (`application_id`) REFERENCES `candidate_applications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `candidate_personal`
--

LOCK TABLES `candidate_personal` WRITE;
/*!40000 ALTER TABLE `candidate_personal` DISABLE KEYS */;
INSERT INTO `candidate_personal` (`id`, `application_id`, `full_name`, `mobile_number`, `date_of_birth`, `gender`, `profile_photo_path`, `selfie_verification_status`, `created_at`, `updated_at`) VALUES (1,1,'Ramesh Shankar Patil','9820123456','1992-05-14','male','/uploads/candidate_1_rp.jpg','verified','2026-10-25 04:41:20','2026-10-25 05:06:20'),(2,2,'Priya Sundaram','9840234567','1997-08-22','female','/uploads/candidate_2_ps.jpg','verified','2026-11-04 02:41:20','2026-11-04 03:06:20'),(3,3,'Rajesh Kumar Sharma','9811345678','1988-11-05','male','/uploads/candidate_3_rs.jpg','verified','2026-11-09 00:41:20','2026-11-09 01:06:20'),(4,4,'Mohammed Farhan Khan','9848456789','1995-03-18','male','/uploads/candidate_4_fk.jpg','verified','2026-11-06 22:41:20','2026-11-06 23:06:20'),(5,5,'Ananya Mukherjee','9830567890','1999-01-30','female','/uploads/candidate_5_am.jpg','verified','2026-10-29 20:41:20','2026-10-29 21:06:20'),(6,6,'Suresh Basavaraj Naidu','9880678901','1993-09-12','male','/uploads/candidate_6_sn.jpg','verified','2026-10-31 18:41:20','2026-10-31 19:06:20'),(7,7,'Kavita Devi Verma','9826789012','1994-07-08','female','/uploads/candidate_7_kv.jpg','verified','2026-10-26 16:41:20','2026-10-26 17:06:20'),(8,8,'Bhavesh Jignesh Patel','9825890123','1991-12-03','male','/uploads/candidate_8_bp.jpg','verified','2026-11-13 14:41:20','2026-11-13 15:06:20'),(9,9,'Sunita Ganpat Gaikwad','9820901234','1996-04-19','female','/uploads/candidate_9_sg.jpg','verified','2026-10-27 12:41:20','2026-10-27 13:06:20'),(10,10,'Vikramaditya Narayan Rao','9845012345','1985-06-25','male','/uploads/candidate_10_vr.jpg','verified','2026-11-01 10:41:20','2026-11-01 11:06:20'),(11,11,'Deepak Chander Rawat','9810123987','1998-10-10','male','/uploads/candidate_11_dr.jpg','verified','2026-11-09 08:41:20','2026-11-09 09:06:20'),(12,12,'Lakshmi Narayanan','9841234876','1990-02-14','female','/uploads/candidate_12_ln.jpg','verified','2026-11-04 06:41:20','2026-11-04 07:06:20'),(13,13,'Amit Shrikant Joshi','9822345765','2001-08-05','male','/uploads/candidate_13_aj.jpg','verified','2026-10-21 04:41:20','2026-10-21 05:06:20'),(14,14,'Kiran Venkat Reddy','9849456654','1997-11-20','other','/uploads/candidate_14_kr.jpg','pending','2026-11-07 02:41:20','2026-11-07 03:06:20'),(15,15,'Sneha Vilas Deshmukh','9823567543','2000-03-15','female','/uploads/candidate_15_sd.jpg','verified','2026-11-15 00:41:20','2026-11-15 00:41:20'),(16,16,'Manoj Lalit Yadav','9818678432','1996-09-09','male','/uploads/candidate_16_my.jpg','verified','2026-11-13 22:41:20','2026-11-13 22:41:20'),(17,17,'Divya Muralidharan','9884789321','2002-05-18','female','/uploads/candidate_17_dm.jpg','pending','2026-11-15 20:41:20','2026-11-15 20:41:20'),(18,18,'Gopal Krishna Hegde','9844890210','1993-01-22','male','/uploads/candidate_18_gh.jpg','pending','2026-11-15 18:41:20','2026-11-15 18:41:20'),(19,19,'Pooja Chimanbhai Solanki','9898901109','1998-06-30','female','/uploads/candidate_19_ps.jpg','verified','2026-11-14 16:41:20','2026-11-14 16:41:20'),(20,20,'Sandip Kalyan Das','9831012098','1995-12-14','male','/uploads/candidate_20_sd.jpg','pending','2026-11-14 14:41:20','2026-11-14 14:41:20');
/*!40000 ALTER TABLE `candidate_personal` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-18 17:28:22
