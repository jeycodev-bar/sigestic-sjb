const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
export function getPaginationParams(page, limit) {
    const sanitizedPage = Math.max(1, Number(page) || DEFAULT_PAGE);
    const rawLimit = Number(limit) || DEFAULT_LIMIT;
    const sanitizedLimit = Math.min(Math.max(1, rawLimit), MAX_LIMIT);
    return {
        skip: (sanitizedPage - 1) * sanitizedLimit,
        take: sanitizedLimit,
        page: sanitizedPage,
        limit: sanitizedLimit,
    };
}
export function buildPaginatedResponse(data, total, page, limit) {
    const totalPages = Math.ceil(total / limit) || 1;
    return {
        data,
        pagination: {
            total,
            page,
            limit,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
        },
    };
}
