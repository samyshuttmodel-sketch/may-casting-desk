import { getRouteApi } from "@tanstack/react-router";

const api = getRouteApi("/_authenticated");
export const useSession = () => api.useRouteContext().session;
