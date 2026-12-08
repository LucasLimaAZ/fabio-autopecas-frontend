import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  FormGroupDirective,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { Category, CategoryService } from '../../shared/services/category-service';
import { CreateProductPayload, ProductService } from '../../shared/services/product-service';

@Component({
  selector: 'app-new-product',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  templateUrl: './new-product.html',
  styleUrl: './new-product.scss',
})
export class NewProduct implements OnInit {
  readonly productForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    notes: new FormControl('', { nonNullable: true }),
    minimum_amount: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    minimum_stock_by_variant: new FormControl(false, { nonNullable: true }),
    category_id: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(1)],
    }),
    variants: new FormArray([
      this.createVariantGroup(),
    ]),
  });

  loading = false;
  errorMessage = '';
  successMessage = '';
  isEditMode = false;
  productId: number | null = null;
  categories: Category[] = [];
  @ViewChild(FormGroupDirective) private formDirective?: FormGroupDirective;

  constructor(
    private readonly productService: ProductService,
    private readonly categoryService: CategoryService,
    private readonly cdr: ChangeDetectorRef,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
  ) {}

  ngOnInit() {
    this.loadCategories();

    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));

      if (id && Number.isFinite(id)) {
        this.productId = id;
        this.isEditMode = true;
        this.loadProduct(id);
        return;
      }

      this.productId = null;
      this.isEditMode = false;
      this.resetForm();
    });
  }

  goBack() {
    this.router.navigate(['/products']);
  }

  onSubmit() {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const formValue = this.productForm.getRawValue();
    const product: CreateProductPayload = {
      name: formValue.name,
      notes: formValue.notes || null,
      minimum_amount: formValue.minimum_amount,
      minimum_stock_scope: formValue.minimum_stock_by_variant ? 'variant' : 'product',
      category_id: formValue.category_id as number,
      variants: this.variants.controls.map((variant) => {
        const value = variant.getRawValue();
        return {
          reference: value['reference'] as string,
          amount: value['amount'] as number,
          cost_price: value['cost_price'] as number | null,
          sale_price: value['sale_price'] as number | null,
        };
      }),
    };

    const request$ =
      this.isEditMode && this.productId !== null
        ? this.productService.updateProduct(this.productId, product)
        : this.productService.createProduct(product);

    request$
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: () => {
          if (this.isEditMode) {
            this.successMessage = 'Produto atualizado com sucesso.';
            this.router.navigate(['/products']);
            return;
          }

          this.successMessage = 'Produto cadastrado com sucesso.';
          this.resetForm();
        },
        error: () => {
          if (this.isEditMode) {
            this.errorMessage = 'Não foi possível atualizar o produto. Tente novamente.';
            return;
          }

          this.errorMessage = 'Não foi possível cadastrar o produto. Tente novamente.';
        },
      });
  }

  private loadCategories() {
    this.categoryService
      .getCategories()
      .pipe(finalize(() => this.cdr.detectChanges()))
      .subscribe({
        next: (categories) => {
          this.categories = categories;
        },
        error: () => {
          this.categories = [];
          this.errorMessage = 'Não foi possível carregar as categorias.';
        },
      });
  }

  private loadProduct(id: number) {
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.productService
      .getProductById(id)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (product) => {
          this.productForm.reset({
            name: product.name,
            notes: product.notes ?? '',
            minimum_amount: product.minimum_amount,
            minimum_stock_by_variant: product.minimum_stock_scope === 'variant',
            category_id: product.category_id,
          });
          this.variants.clear();
          for (const variant of product.variants ?? []) {
            this.variants.push(this.createVariantGroup(variant));
          }
          if (this.variants.length === 0) {
            this.variants.push(this.createVariantGroup());
          }
        },
        error: () => {
          this.errorMessage = 'Não foi possível carregar o produto para edição.';
          this.router.navigate(['/products']);
        },
      });
  }

  private resetForm() {
    const initialValues = {
      name: '',
      notes: '',
      minimum_amount: 0,
      minimum_stock_by_variant: false,
      category_id: null,
    };

    if (this.formDirective) {
      this.formDirective.resetForm(initialValues);
    } else {
      this.productForm.reset(initialValues);
    }
    this.variants.clear();
    this.variants.push(this.createVariantGroup());
  }

  get variants(): FormArray<FormGroup> {
    return this.productForm.controls.variants;
  }

  addVariant() {
    this.variants.push(this.createVariantGroup());
  }

  removeVariant(index: number) {
    if (this.variants.length > 1) {
      this.variants.removeAt(index);
    }
  }

  private createVariantGroup(variant?: {
    reference: string;
    amount: number;
    cost_price: number | null;
    sale_price: number | null;
  }): FormGroup {
    return new FormGroup({
      reference: new FormControl(variant?.reference ?? '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      amount: new FormControl(variant?.amount ?? 0, {
        nonNullable: true,
        validators: [Validators.required, Validators.min(0)],
      }),
      cost_price: new FormControl<number | null>(variant?.cost_price ?? null, {
        validators: [Validators.min(0)],
      }),
      sale_price: new FormControl<number | null>(variant?.sale_price ?? null, {
        validators: [Validators.min(0)],
      }),
    });
  }
}
