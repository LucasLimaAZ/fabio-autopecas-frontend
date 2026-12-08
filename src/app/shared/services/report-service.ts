import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

export interface ProductSalesSummary {
  product_id: number;
  product_name: string;
  ref: string;
  category_id?: number;
  total_quantity: number;
  total_amount: string | number;
  average_unit_price?: string | number;
}

export interface SoldProductItem {
  sale_id: number;
  sale_date: string;
  product_id: number;
  product_name: string;
  ref?: string;
  category_id?: number;
  quantity: number;
  unit_price?: string;
  subtotal?: string;
}

export interface ProductsSoldReport {
  startDate: string;
  endDate: string;
  totalSales: number;
  totalItems: number;
  page: number;
  limit: number;
  totalPages: number;
  items: SoldProductItem[];
}

export interface TopProductsReport {
  startDate: string;
  endDate: string;
  limit?: number;
  totalSales?: number;
  totalProducts?: number;
  items: ProductSalesSummary[];
}

export interface RevenueReport {
  startDate: string;
  endDate: string;
  totalSales: number;
  totalRevenue: string | number;
}

export interface LowStockItem {
  id: number;
  name: string;
  ref: string;
  category_id?: number;
  amount: number;
  minimum_amount: number;
  missing_amount: number;
  sale_price: string | number;
  minimum_stock_scope?: 'product' | 'variant';
  variant?: { id?: number; reference: string; amount: number } | null;
}

export interface LowStockReport {
  totalProducts: number;
  items: LowStockItem[];
}

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  private readonly endpoint = `${environment.apiUrl}/sale/report`;

  constructor(private readonly http: HttpClient) {}

  getProductsSoldReport(
    startDate: string,
    endDate: string,
    page = 1,
    limit = 20,
  ): Observable<ProductsSoldReport> {
    const params = new HttpParams()
      .set('startDate', startDate)
      .set('endDate', endDate)
      .set('page', page)
      .set('limit', limit);

    return this.http.get<ProductsSoldReport>(`${this.endpoint}/products`, { params });
  }

  getTopProductsReport(
    startDate: string,
    endDate: string,
    limit = 10,
  ): Observable<TopProductsReport> {
    const params = new HttpParams()
      .set('startDate', startDate)
      .set('endDate', endDate)
      .set('limit', limit);

    return this.http.get<TopProductsReport>(`${this.endpoint}/top-products`, { params });
  }

  getRevenueReport(startDate: string, endDate: string): Observable<RevenueReport> {
    const params = new HttpParams().set('startDate', startDate).set('endDate', endDate);

    return this.http.get<RevenueReport>(`${this.endpoint}/revenue`, { params });
  }

  getLowStockReport(): Observable<LowStockReport> {
    return this.http.get<LowStockReport>(`${this.endpoint}/low-stock`);
  }
}
