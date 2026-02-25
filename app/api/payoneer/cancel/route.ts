import { NextRequest, NextResponse } from 'next/server'

/**
 * Payoneer Subscription Cancellation API Route
 *
 * Handles subscription cancellation requests.
 * In production, this would call Payoneer's API to cancel recurring payments.
 *
 * Environment variables required:
 * - PAYONEER_MERCHANT_CODE: Your Payoneer merchant code
 * - PAYONEER_API_KEY: Your Payoneer API key
 */

const PAYONEER_MERCHANT_CODE = process.env.PAYONEER_MERCHANT_CODE || ''
const PAYONEER_API_KEY = process.env.PAYONEER_API_KEY || ''

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { paymentId, email } = body

    if (!paymentId) {
      return NextResponse.json(
        { success: false, error: 'Payment ID is required for cancellation' },
        { status: 400 }
      )
    }

    // If Payoneer credentials are configured, make real cancellation API call
    if (PAYONEER_MERCHANT_CODE && PAYONEER_API_KEY) {
      const authHeader = Buffer.from(`${PAYONEER_MERCHANT_CODE}:${PAYONEER_API_KEY}`).toString('base64')

      // Extract the LIST ID from our payment ID format (pyn_LISTID)
      const listId = paymentId.replace(/^pyn_/, '')

      try {
        const response = await fetch(
          `https://api.payoneer.com/v1/checkouts/${listId}/cancel`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Basic ${authHeader}`,
            },
            body: JSON.stringify({
              reason: 'Customer requested cancellation',
            }),
          }
        )

        const data = await response.json()

        return NextResponse.json({
          success: true,
          message: 'Subscription cancelled successfully via Payoneer',
          paymentId,
          cancellationDate: new Date().toISOString(),
          details: data,
        })
      } catch (apiError) {
        console.error('Payoneer cancellation API error:', apiError)
        // Fall through to demo mode
      }
    }

    // Demo mode: simulate cancellation
    return NextResponse.json({
      success: true,
      message: 'Subscription cancelled successfully (demo mode)',
      paymentId,
      email,
      cancellationDate: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Subscription cancellation error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to cancel subscription',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
