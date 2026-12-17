'use strict';

/** Optional ?page=&limit= slicing; without params the full list is returned. */
function paginate(items, query = {}) {
  const page = Number(query.page);
  const limit = Number(query.limit);
  if (!page || !limit) return { items, total: items.length };
  const start = (page - 1) * limit;
  return { items: items.slice(start, start + limit), total: items.length, page, limit };
}

module.exports = { paginate };
