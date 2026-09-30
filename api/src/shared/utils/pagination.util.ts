// api/src/shared/utils/pagination.util.ts
export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

export interface PaginatedResult<T> {
    data: T[];
    pagination: PaginationMeta;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

export function getPaginationParams(page?: number, limit?: number) {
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

export function buildPaginatedResponse<T>(
    data: T[],
    total: number,
    page: number,
    limit: number
): PaginatedResult<T> {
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