ALTER TABLE `products` ADD `stripeLink` varchar(500);--> statement-breakpoint
ALTER TABLE `products` ADD `imageUrl` text;--> statement-breakpoint
ALTER TABLE `products` ADD `downloadUrl` text;--> statement-breakpoint
ALTER TABLE `products` ADD CONSTRAINT `products_stripeLink_unique` UNIQUE(`stripeLink`);