CREATE TABLE `integrityChecks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`hashBefore` varchar(255) NOT NULL,
	`hashAfter` varchar(255) NOT NULL,
	`status` enum('valid','modified','corrupted') NOT NULL DEFAULT 'valid',
	`checkType` varchar(100) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `integrityChecks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `productBilling` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`descriptor` varchar(255),
	`unitLabel` varchar(100),
	`taxCode` varchar(50),
	`currency` varchar(3) NOT NULL DEFAULT 'USD',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `productBilling_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `productDistribution` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`web` boolean NOT NULL DEFAULT true,
	`mobile` boolean NOT NULL DEFAULT true,
	`offline` boolean NOT NULL DEFAULT false,
	`mirrored` boolean NOT NULL DEFAULT false,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `productDistribution_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `productFormats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`type` varchar(50) NOT NULL,
	`duration` varchar(50),
	`pages` int,
	`fileSize` varchar(50),
	`url` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `productFormats_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `syncEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`eventType` varchar(100) NOT NULL,
	`status` enum('pending','success','failed','partial') NOT NULL DEFAULT 'pending',
	`source` varchar(100) NOT NULL,
	`details` json,
	`error` text,
	`duration` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `syncEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `yinAITechYangProducts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`uid` varchar(36) NOT NULL,
	`baseId` varchar(255) NOT NULL,
	`title` varchar(500) NOT NULL,
	`category` varchar(100) NOT NULL,
	`description` text,
	`ecosystem` varchar(100) NOT NULL DEFAULT 'YinAITechYang',
	`level` varchar(50) NOT NULL,
	`price` decimal(10,2) NOT NULL,
	`language` varchar(10) NOT NULL DEFAULT 'en',
	`avatarColor` varchar(50),
	`version` varchar(50) NOT NULL,
	`sourceUrl` text,
	`integrityHash` varchar(255) NOT NULL,
	`watchdog` boolean NOT NULL DEFAULT true,
	`originalDate` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `yinAITechYangProducts_id` PRIMARY KEY(`id`),
	CONSTRAINT `yinAITechYangProducts_uid_unique` UNIQUE(`uid`),
	CONSTRAINT `yinAITechYangProducts_baseId_unique` UNIQUE(`baseId`)
);
