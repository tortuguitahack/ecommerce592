ALTER TABLE `yinAITechYangProducts` ADD `purchaseCount` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `yinAITechYangProducts` ADD `multiplier` decimal(10,4) DEFAULT '1.0000' NOT NULL;--> statement-breakpoint
ALTER TABLE `yinAITechYangProducts` ADD `visibilityBoost` decimal(10,2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE `yinAITechYangProducts` ADD `lastPurchaseDate` timestamp;