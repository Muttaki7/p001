import type { Resource } from "./types";

export const hr: Resource = {
  key: "hr", title: "HR - Employees", singular: "Employee", model: "employee", dateField: "joinDate",
  fields: [
    { name: "code", label: "Employee ID", type: "text", required: true, list: true, search: true },
    { name: "name", label: "Name", type: "text", required: true, list: true, search: true },
    { name: "position", label: "Position", type: "text", required: true, list: true, search: true },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone", type: "text" },
    { name: "joinDate", label: "Joined", type: "date", required: true, list: true },
    { name: "salary", label: "Monthly salary", type: "money", required: true },
    { name: "employment", label: "Employment", type: "select", options: ["ACTIVE", "INACTIVE"], required: true, list: true, filter: true },
  ],
};

export const leave: Resource = {
  key: "leave", title: "HR - Leave", singular: "Leave request", model: "leaveRequest",
  workflow: true, dateField: "startDate",
  check: (v) => ((v.endDate as Date) < (v.startDate as Date) ? "End date must not be before the start date." : null),
  fields: [
    { name: "employeeId", label: "Employee", type: "employee", required: true, list: true },
    { name: "type", label: "Leave type", type: "select", options: ["Annual", "Casual", "Sick", "Unpaid"], required: true, list: true, filter: true },
    { name: "startDate", label: "From", type: "date", required: true, list: true },
    { name: "endDate", label: "To", type: "date", required: true, list: true },
    { name: "reason", label: "Reason", type: "textarea", required: true, search: true },
  ],
};
