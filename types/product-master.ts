export type MasterStatus = "ACTIVE" | "DEACTIVE";

/* -------------------------------------------------------------------------- */
/* Product Category                                                            */
/* -------------------------------------------------------------------------- */

export interface ProductCategoryItem {
  id: string;
  uuid: string;
  product_category_name: string;
  status: MasterStatus;
  created_at?: string;
  updated_at?: string;
  raw?: Record<string, unknown>;
}

export interface ProductCategoryListParams {
  page: number;
  per_page: number;
  status?: MasterStatus | "ALL";
  search?: string;
}

export interface ProductCategoryListResult {
  items: ProductCategoryItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface ProductCategoryFormValues {
  product_category_name: string;
  status: MasterStatus;
}

export interface ProductCategoryPayload {
  product_category_name: string;
  status: MasterStatus;
}

/* -------------------------------------------------------------------------- */
/* Product                                                                     */
/* -------------------------------------------------------------------------- */

export interface ProductItem {
  id: string;
  uuid: string;
  product_name: string;
  insurance_company_uuid: string;
  insurance_company_name: string;
  product_category_uuid: string;
  product_category_name: string;
  major_class?: string;
  contract_type?: string;
  code?: string;
  status: MasterStatus;
  created_at?: string;
  updated_at?: string;
  raw?: Record<string, unknown>;
}

export interface ProductListParams {
  page: number;
  per_page: number;
  status?: MasterStatus | "ALL";
  search?: string;
}

export interface ProductListResult {
  items: ProductItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface ProductFormValues {
  product_name: string;
  insurance_company_uuid: string;
  product_category_uuid: string;
  status: MasterStatus;
}

export interface ProductPayload {
  product_name: string;
  insurance_company_uuid: string;
  product_category_uuid: string;
  status?: MasterStatus;
}

/* -------------------------------------------------------------------------- */
/* Sub Product                                                                 */
/* -------------------------------------------------------------------------- */

export interface SumInsuredRow {
  local_id: string;
  uuid?: string;
  min_age: number;
  max_age: number;
  total_sum: string;
}

export interface RiderRow {
  local_id: string;
  uuid?: string;
  rider_name: string;
}

export interface SubProductItem {
  id: string;
  uuid: string;
  sub_product_name: string;
  product_uuid: string;
  product_id?: string;
  product_name: string;
  insurance_company_name: string;
  year: string;
  pre_hospital: string;
  post_hospital: string;
  copayment: string;
  is_copayment: number;
  copayment_exist: string;
  is_rider: boolean;
  new_irda?: string;
  renewal_irda?: string;
  new_orc?: string;
  renewal_orc?: string;
  new_payable?: string;
  renewal_payable?: string;
  rollover_irda?: string;
  rollover_orc?: string;
  rollover_payable?: string;
  child_seperation_age?: string;
  min_age?: string;
  max_age?: string;
  rider_name?: string;
  sum_insured?: string;
  toggle?: number | string;
  admin_id?: string;
  admin_user?: string;
  admin_state?: string;
  admin_time?: string;
  sum_insured_rows: SumInsuredRow[];
  rider_rows: RiderRow[];
  status: MasterStatus;
  created_at?: string;
  updated_at?: string;
  raw?: Record<string, unknown>;
}

export interface SubProductListParams {
  page: number;
  per_page: number;
  status?: MasterStatus | "ALL";
  search?: string;
}

export interface SubProductListResult {
  items: SubProductItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface SubProductFormValues {
  sub_product_name: string;
  product_uuid: string;
  year: string;
  pre_hospital: string;
  post_hospital: string;
  copayment_enabled: boolean;
  copayment: string;
  rider_enabled: boolean;
  status: MasterStatus;
}

export interface SubProductPayload {
  sub_product_name: string;
  product_uuid: string;
  year: string;
  pre_hospital: string;
  post_hospital: string;
  copayment_exist: "TRUE" | "FALSE";
  is_copayment: 1 | 0;
  copayment?: string;
  sum_insured: Array<{
    sum_insured_uuid?: string;
    min_age: number;
    max_age: number;
    total_sum: number;
  }>;
  rider?: Array<{
    rider_uuid?: string;
    rider_name: string;
  }>;
  status?: MasterStatus;
}
