-- Add interested_in column to contact_inquiries for product-interest radio selection
ALTER TABLE `contact_inquiries`
  ADD COLUMN `interested_in` VARCHAR(32) NULL DEFAULT NULL AFTER `inquiry_type`;
