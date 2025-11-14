CREATE TABLE `amazonTrackingIds` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`region` varchar(50) NOT NULL,
	`trackingId` varchar(100) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`performanceScore` decimal(5,2) DEFAULT '0.00',
	`totalClicks` int DEFAULT 0,
	`totalConversions` int DEFAULT 0,
	`totalEarnings` decimal(12,2) DEFAULT '0.00',
	`lastUsed` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `amazonTrackingIds_id` PRIMARY KEY(`id`)
);
