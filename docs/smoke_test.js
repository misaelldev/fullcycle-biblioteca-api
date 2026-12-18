import http from 'k6/http';
import { check, group, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';

export const options = {
  vus: 10,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<200'],
  },
};

export function setup() {
  const seedRes = http.post(`${BASE_URL}/seed/`);
  check(seedRes, {
    'seed retornou 200 ou 201': (r) => r.status === 200 || r.status === 201,
  });
}

export default function () {
  group('API endpoints', () => {
    const rootRes = http.get(`${BASE_URL}/`);
    check(rootRes, { 'GET / -> 200': (r) => r.status === 200 });

    const booksRes = http.get(`${BASE_URL}/books/`);
    check(booksRes, {
      'GET /books/ -> 200 com itens': (r) =>
        r.status === 200 && Array.isArray(r.json()) && r.json().length > 0,
    });

    const searchRes = http.get(`${BASE_URL}/books/?search=Tolkien`);
    check(searchRes, { 'GET /books/?search= -> 200': (r) => r.status === 200 });

    const membersRes = http.get(`${BASE_URL}/members/`);
    check(membersRes, { 'GET /members/ -> 200': (r) => r.status === 200 });

    const loansRes = http.get(`${BASE_URL}/loans/`);
    check(loansRes, { 'GET /loans/ -> 200': (r) => r.status === 200 });

    const overdueRes = http.get(`${BASE_URL}/loans/?status=overdue`);
    check(overdueRes, { 'GET /loans/?status=overdue -> 200': (r) => r.status === 200 });

    const metricsRes = http.get(`${BASE_URL}/metrics`);
    check(metricsRes, {
      'GET /metrics -> 200': (r) =>
        r.status === 200 && r.body.includes('http_requests_total'),
    });
  });

  sleep(0.5);
}