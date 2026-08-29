CREATE TABLE `bid_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text NOT NULL,
	`version_number` integer NOT NULL,
	`snapshot_json` text NOT NULL,
	`output_language` text DEFAULT 'vi',
	`markdown_output` text,
	`approved_at` text NOT NULL,
	FOREIGN KEY (`bid_id`) REFERENCES `bids`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `bids` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`document_code` text DEFAULT '',
	`version` text DEFAULT '1.0',
	`effective_date` text DEFAULT '',
	`pic` text DEFAULT '',
	`reviewer` text DEFAULT '',
	`update_date` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `complexity_levels` (
	`id` text PRIMARY KEY NOT NULL,
	`parameter_id` text NOT NULL,
	`index` integer NOT NULL,
	`name` text NOT NULL,
	`wbs_point` real NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`parameter_id`) REFERENCES `estimation_parameters`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `delivery_milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`schedule_id` text NOT NULL,
	`index` integer NOT NULL,
	`milestone` text NOT NULL,
	`deliverables` text DEFAULT '',
	`plan_release_date` text DEFAULT '',
	`acceptance_criteria` text DEFAULT '',
	`note` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`schedule_id`) REFERENCES `master_schedules`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `effort_distribution_items` (
	`id` text PRIMARY KEY NOT NULL,
	`parameter_id` text NOT NULL,
	`index` integer NOT NULL,
	`process` text NOT NULL,
	`percentage` real NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`parameter_id`) REFERENCES `estimation_parameters`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `estimation_details` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text NOT NULL,
	`parameters_snapshot_json` text,
	`total_md` real DEFAULT 0,
	`offshore_md` real DEFAULT 0,
	`brse_se_md` real DEFAULT 0,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`bid_id`) REFERENCES `bids`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `estimation_details_bid_id_unique` ON `estimation_details` (`bid_id`);--> statement-breakpoint
CREATE TABLE `estimation_line_items` (
	`id` text PRIMARY KEY NOT NULL,
	`estimation_detail_id` text NOT NULL,
	`index` integer NOT NULL,
	`function_name` text NOT NULL,
	`sub_function` text DEFAULT '',
	`rc` text DEFAULT '',
	`note1` text DEFAULT '',
	`complexity_level` text NOT NULL,
	`complexity_rationale` text DEFAULT '',
	`wbs_point` real NOT NULL,
	`adjusted_wbs_point` real NOT NULL,
	`specific_adjusted_rate` real DEFAULT 1 NOT NULL,
	`note2` text DEFAULT '',
	`total_effort_md` real NOT NULL,
	`effort_requirement` real NOT NULL,
	`effort_design` real NOT NULL,
	`effort_coding` real NOT NULL,
	`effort_testing` real NOT NULL,
	`effort_deployment` real NOT NULL,
	`effort_uat_support` real NOT NULL,
	`effort_management` real NOT NULL,
	`confidence_score` integer DEFAULT 50,
	`review_flag` integer DEFAULT false,
	`review_reason` text DEFAULT '',
	`risk_level` text DEFAULT 'medium',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`estimation_detail_id`) REFERENCES `estimation_details`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `estimation_parameters` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text,
	`adjustment_rate` real DEFAULT 1 NOT NULL,
	`coding_productivity` real DEFAULT 2 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `estimation_parameters_bid_id_unique` ON `estimation_parameters` (`bid_id`);--> statement-breakpoint
CREATE TABLE `estimation_summaries` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text NOT NULL,
	`subtotal_offshore` real DEFAULT 0,
	`subtotal_brse_se` real DEFAULT 0,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`bid_id`) REFERENCES `bids`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `estimation_summaries_bid_id_unique` ON `estimation_summaries` (`bid_id`);--> statement-breakpoint
CREATE TABLE `estimation_summary_items` (
	`id` text PRIMARY KEY NOT NULL,
	`summary_id` text NOT NULL,
	`index` integer NOT NULL,
	`work` text NOT NULL,
	`effort_offshore_mm` real NOT NULL,
	`effort_brse_se_mm` real NOT NULL,
	`note` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`summary_id`) REFERENCES `estimation_summaries`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `headcount_rate_items` (
	`id` text PRIMARY KEY NOT NULL,
	`quotation_id` text NOT NULL,
	`role` text NOT NULL,
	`level` text NOT NULL,
	`years_of_experience` text DEFAULT '',
	`amount` real NOT NULL,
	`currency` text NOT NULL,
	`note` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`quotation_id`) REFERENCES `quotations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `master_schedules` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`bid_id`) REFERENCES `bids`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `master_schedules_bid_id_unique` ON `master_schedules` (`bid_id`);--> statement-breakpoint
CREATE TABLE `onsite_offshore_items` (
	`id` text PRIMARY KEY NOT NULL,
	`parameter_id` text NOT NULL,
	`index` integer NOT NULL,
	`site` text NOT NULL,
	`value` real NOT NULL,
	`remarks` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`parameter_id`) REFERENCES `estimation_parameters`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `organization_charts` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`bid_id`) REFERENCES `bids`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `organization_charts_bid_id_unique` ON `organization_charts` (`bid_id`);--> statement-breakpoint
CREATE TABLE `organization_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`chart_id` text NOT NULL,
	`index` integer NOT NULL,
	`company` text NOT NULL,
	`role` text NOT NULL,
	`responsibility` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`chart_id`) REFERENCES `organization_charts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `quotation_stage_items` (
	`id` text PRIMARY KEY NOT NULL,
	`quotation_id` text NOT NULL,
	`stage` text NOT NULL,
	`effort_mm` real NOT NULL,
	`unit_price` real NOT NULL,
	`currency` text NOT NULL,
	`amount` real NOT NULL,
	`note` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`quotation_id`) REFERENCES `quotations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `quotations` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text NOT NULL,
	`customer_company_name` text DEFAULT '',
	`customer_address` text DEFAULT '',
	`customer_email` text DEFAULT '',
	`notes` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`bid_id`) REFERENCES `bids`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quotations_bid_id_unique` ON `quotations` (`bid_id`);--> statement-breakpoint
CREATE TABLE `schedule_phases` (
	`id` text PRIMARY KEY NOT NULL,
	`schedule_id` text NOT NULL,
	`index` integer NOT NULL,
	`phase` text NOT NULL,
	`month_plan_json` text DEFAULT '[]',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`schedule_id`) REFERENCES `master_schedules`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `scope_assumptions` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text NOT NULL,
	`overview` text DEFAULT '',
	`function_scope` text DEFAULT '',
	`out_of_scope` text DEFAULT '',
	`preconditions_and_assumptions` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`bid_id`) REFERENCES `bids`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `scope_assumptions_bid_id_unique` ON `scope_assumptions` (`bid_id`);--> statement-breakpoint
CREATE TABLE `scope_of_work_items` (
	`id` text PRIMARY KEY NOT NULL,
	`scope_assumption_id` text NOT NULL,
	`index` integer NOT NULL,
	`item` text NOT NULL,
	`description` text DEFAULT '',
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`scope_assumption_id`) REFERENCES `scope_assumptions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `uploaded_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`bid_id` text NOT NULL,
	`file_name` text NOT NULL,
	`file_type` text NOT NULL,
	`file_path` text NOT NULL,
	`status` text DEFAULT 'uploaded' NOT NULL,
	`extracted_text` text,
	`summary` text,
	`error_message` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`bid_id`) REFERENCES `bids`(`id`) ON UPDATE no action ON DELETE cascade
);
