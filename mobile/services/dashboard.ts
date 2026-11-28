import {
  apiGet,
  apiPost,
} from './api';
import {
  DashboardOverview,
  DishPopularity,
  CustomerDemographics,
  OwnerLoginRequest,
  OwnerLoginResponse,
} from '../types/dashboard';

const DASHBOARD_ENDPOINT = 'dashboard/';

/**
 * Get dashboard overview with metrics for last 30 days
 */
export const getDashboardOverview = async (): Promise<DashboardOverview> => {
  return apiGet<DashboardOverview>(`${DASHBOARD_ENDPOINT}overview/overview/`);
};

/**
 * Get top popular dishes from receipt data
 */
export const getTopDishes = async (): Promise<DishPopularity> => {
  return apiGet<DishPopularity>(`${DASHBOARD_ENDPOINT}dishes/dishes/`);
};

/**
 * Get customer demographics and preferences
 */
export const getCustomerDemographics = async (): Promise<CustomerDemographics> => {
  return apiGet<CustomerDemographics>(`${DASHBOARD_ENDPOINT}demographics/demographics/`);
};

/**
 * Login as restaurant owner
 */
export const ownerLogin = async (
  email: string,
  password: string
): Promise<OwnerLoginResponse> => {
  return apiPost<OwnerLoginResponse>(`${DASHBOARD_ENDPOINT}login/login/`, {
    email,
    password,
  });
};
