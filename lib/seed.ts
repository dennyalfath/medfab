import type { AppRecord, DataStore, MenuKey } from './types'

/**
 * Sample data in the medical device theme, so that every menu has something
 * to open, filter and search on the first visit. IDs are fixed so that
 * references between records (PO -> supplier, shipment -> batch...) line up.
 */

const DAY = 24 * 60 * 60 * 1000

function rec(id: string, daysAgo: number, by: string, data: Record<string, string>, extra: string[] = []): AppRecord {
  const created = new Date(Date.now() - daysAgo * DAY).toISOString()
  const history = [{ at: created, by, text: 'Created' }]
  extra.forEach((text, i) => {
    history.push({ at: new Date(Date.now() - (daysAgo - 0.2 * (i + 1)) * DAY).toISOString(), by, text })
  })
  const updated = history[history.length - 1].at
  return { id, createdAt: created, createdBy: by, updatedAt: updated, data, history }
}

export function seedStore(): DataStore {
  const by = 'Sample data'

  const suppliers: AppRecord[] = [
    rec('sup-1', 60, by, { code: 'SUP-NUSA-NW', name: 'Nusa Nonwoven Co.', country: 'Indonesia', contact: 'Rina Hartono', email: 'rina@nusanonwoven.example', lead_time: '14', status: 'Active' }),
    rec('sup-2', 58, by, { code: 'SUP-BAJA-SW', name: 'Bajaraya Steelworks', country: 'Indonesia', contact: 'Teguh Wibowo', email: 'teguh@bajaraya.example', lead_time: '21', status: 'Active' }),
    rec('sup-3', 55, by, { code: 'SUP-PAC-VAL', name: 'Pacific Valve Systems', country: 'Singapore', contact: 'Lim Wei Jie', email: 'weijie@pacificvalve.example', lead_time: '30', status: 'Active' }),
    rec('sup-4', 50, by, { code: 'SUP-MEDI-PK', name: 'Medipack Supplies', country: 'Indonesia', contact: 'Ayu Lestari', email: 'ayu@medipack.example', lead_time: '7', status: 'Active' }),
    rec('sup-5', 45, by, { code: 'SUP-ELAS-CP', name: 'Elastex Components', country: 'Malaysia', contact: 'Farid Hassan', email: 'farid@elastex.example', lead_time: '18', status: 'Active' }),
    rec('sup-6', 40, by, { code: 'SUP-OLD-FLEX', name: 'Flexiline Trading', country: 'Indonesia', contact: 'Yudi Prasetyo', email: 'yudi@flexiline.example', lead_time: '10', status: 'Inactive' }),
  ]

  const materials: AppRecord[] = [
    rec('mat-1', 60, by, { code: 'MAT-MELT-25', name: 'Meltblown filter fabric 25 gsm', type: 'Raw material', uom: 'Kg', min_stock: '800', supplier: 'sup-1', status: 'Active' }),
    rec('mat-2', 60, by, { code: 'MAT-SPUN-30', name: 'Spunbond fabric 30 gsm', type: 'Raw material', uom: 'Kg', min_stock: '1200', supplier: 'sup-1', status: 'Active' }),
    rec('mat-3', 58, by, { code: 'MAT-NOSE-WIRE', name: 'Nose bridge wire', type: 'Component', uom: 'Meter', min_stock: '5000', supplier: 'sup-5', status: 'Active' }),
    rec('mat-4', 58, by, { code: 'MAT-EAR-LOOP', name: 'Elastic ear loop', type: 'Component', uom: 'Meter', min_stock: '10000', supplier: 'sup-5', status: 'Active' }),
    rec('mat-5', 56, by, { code: 'MAT-CYL-10L', name: 'Steel cylinder shell 10 L', type: 'Component', uom: 'Piece', min_stock: '150', supplier: 'sup-2', status: 'Active' }),
    rec('mat-6', 56, by, { code: 'MAT-CYL-40L', name: 'Steel cylinder shell 40 L', type: 'Component', uom: 'Piece', min_stock: '60', supplier: 'sup-2', status: 'Active' }),
    rec('mat-7', 54, by, { code: 'MAT-VALVE-540', name: 'Cylinder valve CGA 540', type: 'Component', uom: 'Piece', min_stock: '200', supplier: 'sup-3', status: 'Active' }),
    rec('mat-8', 50, by, { code: 'MAT-BOX-50', name: 'Carton box for 50 masks', type: 'Packaging', uom: 'Piece', min_stock: '2000', supplier: 'sup-4', status: 'Active' }),
  ]

  const products: AppRecord[] = [
    rec('prd-1', 60, by, { code: 'PRD-MASK-3P', name: 'Surgical mask 3-ply', category: 'Respiratory protection', uom: 'Box', batch_size: '2000', status: 'Active', description: 'Disposable 3-ply surgical mask, box of 50.' }),
    rec('prd-2', 60, by, { code: 'PRD-MASK-N95', name: 'Respirator mask N95', category: 'Respiratory protection', uom: 'Box', batch_size: '1000', status: 'Active', description: 'Folded N95 respirator with nose bridge, box of 20.' }),
    rec('prd-3', 58, by, { code: 'PRD-OXY-10L', name: 'Oxygen cylinder 10 L', category: 'Oxygen therapy', uom: 'Cylinder', batch_size: '120', status: 'Active', description: 'Medical oxygen cylinder, 10 litre, filled and sealed.' }),
    rec('prd-4', 58, by, { code: 'PRD-OXY-40L', name: 'Oxygen cylinder 40 L', category: 'Oxygen therapy', uom: 'Cylinder', batch_size: '60', status: 'Active', description: 'Medical oxygen cylinder, 40 litre, filled and sealed.' }),
    rec('prd-5', 55, by, { code: 'PRD-REG-FLOW', name: 'Oxygen regulator with flow meter', category: 'Oxygen therapy', uom: 'Piece', batch_size: '300', status: 'Active' }),
    rec('prd-6', 52, by, { code: 'PRD-OXI-FP', name: 'Fingertip pulse oximeter', category: 'Monitoring devices', uom: 'Piece', batch_size: '500', status: 'Active' }),
    rec('prd-7', 50, by, { code: 'PRD-CAN-NAS', name: 'Nasal cannula adult', category: 'Oxygen therapy', uom: 'Piece', batch_size: '1500', status: 'Inactive' }),
  ]

  const customers: AppRecord[] = [
    rec('cus-1', 60, by, { code: 'CUS-HS-001', name: 'Harapan Sehat Hospital', type: 'Hospital', city: 'Jakarta', email: 'purchasing@harapansehat.example', status: 'Active' }),
    rec('cus-2', 58, by, { code: 'CUS-DST-001', name: 'Mitra Medika Distribusi', type: 'Distributor', city: 'Surabaya', email: 'order@mitramedika.example', status: 'Active' }),
    rec('cus-3', 55, by, { code: 'CUS-PH-001', name: 'Apotek Sehati Chain', type: 'Pharmacy', city: 'Bandung', email: 'supply@sehati.example', status: 'Active' }),
    rec('cus-4', 50, by, { code: 'CUS-GOV-001', name: 'Provincial Health Office', type: 'Government', city: 'Semarang', email: 'logistics@dinkes.example', status: 'Active' }),
    rec('cus-5', 45, by, { code: 'CUS-HS-002', name: 'Bunda Kasih Clinic', type: 'Hospital', city: 'Medan', email: 'admin@bundakasih.example', status: 'Inactive' }),
  ]

  const storage_locations: AppRecord[] = [
    rec('loc-1', 60, by, { code: 'LOC-RAW-01', name: 'Raw materials warehouse', type: 'Warehouse', capacity: '400', status: 'Active' }),
    rec('loc-2', 60, by, { code: 'LOC-CLN-A', name: 'Cleanroom A', type: 'Cleanroom', capacity: '60', status: 'Active' }),
    rec('loc-3', 58, by, { code: 'LOC-FG-01', name: 'Finished goods warehouse', type: 'Warehouse', capacity: '500', status: 'Active' }),
    rec('loc-4', 58, by, { code: 'LOC-QRT-01', name: 'Quarantine area', type: 'Quarantine', capacity: '30', status: 'Active' }),
    rec('loc-5', 55, by, { code: 'LOC-YARD-G', name: 'Gas cylinder yard', type: 'Yard', capacity: '250', status: 'Active' }),
  ]

  const purchase_orders: AppRecord[] = [
    rec('po-1', 30, 'Sari Wulandari', { number: 'PO-0001', supplier: 'sup-1', material: 'mat-1', quantity: '2500', unit_price: '185000', status: 'Approved' }, ['Submit for approval', 'Approve']),
    rec('po-2', 28, 'Sari Wulandari', { number: 'PO-0002', supplier: 'sup-2', material: 'mat-5', quantity: '300', unit_price: '420000', status: 'Approved' }, ['Submit for approval', 'Approve']),
    rec('po-3', 12, 'Budi Santoso', { number: 'PO-0003', supplier: 'sup-3', material: 'mat-7', quantity: '400', unit_price: '265000', status: 'Submitted' }, ['Submit for approval']),
    rec('po-4', 6, 'Budi Santoso', { number: 'PO-0004', supplier: 'sup-5', material: 'mat-4', quantity: '20000', unit_price: '1200', status: 'Draft' }),
    rec('po-5', 20, 'Sari Wulandari', { number: 'PO-0005', supplier: 'sup-4', material: 'mat-8', quantity: '4000', unit_price: '3500', status: 'Rejected', reject_reason: 'Price above agreed contract rate' }, ['Submit for approval', 'Reject: Price above agreed contract rate']),
  ]

  const goods_receipts: AppRecord[] = [
    rec('gr-1', 24, 'Sari Wulandari', { number: 'GR-0001', purchase_order: 'po-1', received_qty: '2500', location: 'loc-1', delivery_note: 'DN-20261101', status: 'Accepted' }, ['Accept']),
    rec('gr-2', 5, 'Budi Santoso', { number: 'GR-0002', purchase_order: 'po-2', received_qty: '300', location: 'loc-5', delivery_note: 'DN-20261124', status: 'Pending inspection' }),
  ]

  const production_batches: AppRecord[] = [
    rec('pb-1', 22, 'Sari Wulandari', { number: 'PB-0001', product: 'prd-1', planned_qty: '2000', produced_qty: '1960', line: 'Mask line A', status: 'Completed' }, ['Start production', 'Complete: 1960']),
    rec('pb-2', 18, 'Budi Santoso', { number: 'PB-0002', product: 'prd-3', planned_qty: '120', produced_qty: '118', line: 'Cylinder filling station', status: 'Completed' }, ['Start production', 'Complete: 118']),
    rec('pb-3', 4, 'Sari Wulandari', { number: 'PB-0003', product: 'prd-2', planned_qty: '1000', line: 'Mask line B', status: 'In progress' }, ['Start production']),
    rec('pb-4', 2, 'Budi Santoso', { number: 'PB-0004', product: 'prd-6', planned_qty: '500', line: 'Assembly bench', status: 'Planned' }),
    rec('pb-5', 10, 'Budi Santoso', { number: 'PB-0005', product: 'prd-4', planned_qty: '60', line: 'Cylinder filling station', status: 'Cancelled' }, ['Cancel batch']),
  ]

  const quality_checks: AppRecord[] = [
    rec('qc-1', 15, 'Dewi Anggraini', { number: 'QC-0001', batch: 'pb-1', sample_size: '125', defects_found: '1', status: 'Passed' }, ['Mark as passed']),
    rec('qc-2', 11, 'Dewi Anggraini', { number: 'QC-0002', batch: 'pb-2', sample_size: '20', defects_found: '3', defect_reason: 'Valve seal leakage', status: 'Failed' }, ['Mark as failed: Valve seal leakage']),
    rec('qc-3', 1, 'Raka Pratama', { number: 'QC-0003', batch: 'pb-2', sample_size: '20', defects_found: '0', status: 'Open' }),
  ]

  const shipments: AppRecord[] = [
    rec('sh-1', 12, 'Sari Wulandari', { number: 'SH-0001', customer: 'cus-2', batch: 'pb-1', quantity: '1500', carrier: 'Third-party carrier', status: 'Delivered' }, ['Ship', 'Mark as delivered']),
    rec('sh-2', 3, 'Budi Santoso', { number: 'SH-0002', customer: 'cus-1', batch: 'pb-1', quantity: '400', carrier: 'Own fleet', status: 'Planned' }),
  ]

  const store: Record<MenuKey, AppRecord[]> = {
    products,
    materials,
    suppliers,
    customers,
    storage_locations,
    purchase_orders,
    goods_receipts,
    production_batches,
    quality_checks,
    shipments,
  }
  return store
}
