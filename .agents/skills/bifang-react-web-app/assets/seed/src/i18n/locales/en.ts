import { BRAND } from "../../brand"

export const en = {
  ...BRAND.identity.en,
  ...{
    httpAuthenticationTitle: "Authentication required",
    httpAuthenticationDescription:
      "Your session is unavailable. Authentication is required to continue this operation.",
    httpForbiddenTitle: "Access denied",
    httpForbiddenDescription:
      "You do not have permission to access this resource. Your session has been kept.",
    httpNetworkTitle: "Connection unavailable",
    httpNetworkDescription: "Check your connection before continuing.",
    httpTimeoutTitle: "Request timed out",
    httpTimeoutDescription:
      "The request took too long. Check the result of this action before continuing.",
    httpRateLimitTitle: "Too many requests",
    httpRateLimitDescription: "Wait before continuing.",
    httpServerTitle: "Service unavailable",
    httpServerDescription:
      "The service could not complete this request. Check the result of this action before continuing.",
    httpRequestTitle: "Request could not complete",
    httpRequestDescription: "Check this action's input and permissions before continuing.",
    httpCancelledTitle: "Request cancelled",
    httpCancelledDescription: "This operation has stopped.",
    httpSupersededTitle: "Session changed",
    httpSupersededDescription:
      "This request used an earlier session. Reload this page with the current session.",
    httpAuthenticate: "Authenticate",
    httpDismiss: "Dismiss error",
    routeLoading: "Loading page…",
    routeErrorTitle: "Unable to open this page",
    routeErrorDescription: "Please retry the page or return home.",
    routeRetry: "Retry page",
    backHome: "Back to home"
  },
  notFoundTitle: "Page not found",
  notFoundDescription: "The requested page does not exist.",
  backHome: "Back to home",
  buildVersion: "Build version: {{version}}",
  colorSchemeLabel: "Appearance",
  colorSchemeAuto: "System",
  colorSchemeLight: "Light",
  colorSchemeDark: "Dark",
  paginationNavigation: "Pagination",
  paginationPage: "Page {{page}}",
  paginationPrevious: "Previous page",
  paginationNext: "Next page",
  paginationPageSize: "Items per page",
  routeLoading: "Loading page…",
  routeErrorTitle: "Unable to open this page",
  routeErrorDescription: "Please retry the page or return home.",
  routeRetry: "Retry page",
  unexpectedError: "The application could not start. Please reopen the page."
} as const
