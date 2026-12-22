export const LEADER_ENDPOINTS = {
  LEADER: "/leader",
  LEADER_DATA: "/leader/global-dropdown",
  ROLES: "/leader/role",
  RISK_MANAGERS: "/riskmanager",
  REPORTING_HEAD_DROPDOWN: "/riskmanager/reporting_head_dropdown",
  STATES: "/riskmanager/dropdown/states",
  CITIES: "/riskmanager/dropdown/:id",
  RISK_MANAGERS_LIST: "/riskmanager/list_risk_managers",
  RISK_MANAGERS_UNDER_SALES_MANAGER: "/policy/salesmanager/riskmanager",
  SALES_MANAGERS: "/sales_manager",
  SALES_MANAGERS_LIST: "/sales_manager/list_sales_managers",
} as const;
