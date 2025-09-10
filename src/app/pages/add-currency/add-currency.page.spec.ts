import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddCurrencyPage } from './add-currency.page';

describe('AddCurrencyPage', () => {
  let component: AddCurrencyPage;
  let fixture: ComponentFixture<AddCurrencyPage>;

  beforeEach(async(() => {
    fixture = TestBed.createComponent(AddCurrencyPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
