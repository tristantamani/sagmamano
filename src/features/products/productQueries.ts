import { supabase } from '../../lib/supabase'
import type { Tables } from '../../types/database.types'

export type Product = Tables<'products'>

export type ProductInput = {
  name: string
  sellingPriceCentavos: number
}

export type UpdateProductResult =
  { status: 'updated'; product: Product } | { status: 'stale' }

export type DeleteProductResult = 'deleted' | 'stale'

export async function listProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .is('deleted_at', null)
    .order('name', { ascending: true })

  if (error) {
    throw error
  }

  return data
}

export async function addProduct(input: ProductInput): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert({
      name: input.name,
      selling_price_centavos: input.sellingPriceCentavos,
    })
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function updateProduct(
  id: string,
  input: ProductInput,
  expectedUpdatedAt: string,
): Promise<UpdateProductResult> {
  const { data, error } = await supabase
    .from('products')
    .update({
      name: input.name,
      selling_price_centavos: input.sellingPriceCentavos,
    })
    .eq('id', id)
    .eq('updated_at', expectedUpdatedAt)
    .is('deleted_at', null)
    .select('*')

  if (error) {
    throw error
  }

  if (!data || data.length === 0) {
    return { status: 'stale' }
  }

  return { status: 'updated', product: data[0] }
}

export async function softDeleteProduct(
  id: string,
  expectedUpdatedAt: string,
): Promise<DeleteProductResult> {
  const { data, error } = await supabase
    .from('products')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('updated_at', expectedUpdatedAt)
    .is('deleted_at', null)
    .select('id')

  if (error) {
    throw error
  }

  return data && data.length > 0 ? 'deleted' : 'stale'
}
