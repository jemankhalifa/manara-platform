"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STUDENT_ONLY_REGISTRATION_SUBDOMAINS = void 0;
exports.isStudentOnlyRegistrationSubdomain = isStudentOnlyRegistrationSubdomain;
/**
 * Tenant subdomains where only STUDENT self-registration is enabled (UI + API).
 * Add subdomains here when a platform should hide parent/teacher/instructor signup.
 */
exports.STUDENT_ONLY_REGISTRATION_SUBDOMAINS = new Set([
    'money-map',
]);
function isStudentOnlyRegistrationSubdomain(subdomain) {
    if (!subdomain)
        return false;
    return exports.STUDENT_ONLY_REGISTRATION_SUBDOMAINS.has(subdomain);
}
