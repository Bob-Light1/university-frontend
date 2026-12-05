/**
 * @file campusValueService.js
 * @description "Value delivered" report of a campus — measured counts only.
 *   GET /campus/:campusId/value?period=30d|90d|365d
 *   ADMIN / DIRECTOR: any campus · CAMPUS_MANAGER: their own (403 otherwise).
 */
import api from '../api/axiosInstance';

/**
 * @param {string} campusId
 * @param {string} period — one of VALUE_PERIODS
 * @returns {Promise<object>} the report (`data` of the response)
 */
export const getCampusValue = (campusId, period) =>
  api.get(`/campus/${campusId}/value`, { params: { period } }).then((response) => response.data.data);
