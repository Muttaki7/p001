ALTER TABLE `User`
  ADD COLUMN `pendingApproval` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `mustChangePassword` BOOLEAN NOT NULL DEFAULT false;
