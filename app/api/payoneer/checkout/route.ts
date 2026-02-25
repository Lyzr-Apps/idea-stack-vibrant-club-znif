import { NextRequest, NextResponse } from 'next/server'

/**
 * Payoneer Checkout API Route
 *
 * Proxies payment requests to the Payoneer Checkout API.
 * This server-side route keeps API credentials secure.
 *
 * Payoneer Checkout API docs:
 * https://developer.payoneer.com/docs/checkout
 *
 * Environment variables required:
 * - PAYONEER_MERCHANT_CODE: Your Payoneer merchant code
 * - PAYONEER_API_KEY: Your Payoneer API key (list key or merchant key)
 * - PAYONEER_API_URL: Payoneer API base URL (sandbox or production)
 */

const PAYONEER_API_URL = process.env.PAYONEER_API_URL || 'https://api.payoneer.com/v1/checkouts'
const PAYONEER_MERCHANT_CODE = process.env.PAYONEER_MERCHANT_CODE || ''
const PAYONEER_API_KEY = process.env.PAYONEER_API_KEY || ''

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const {
      merchantId,
      amount,
      currency,
      description,
      customer,
      payment,
      recurring,
      interval,
    } = body

    // Validate required fields
    if (!customer?.email || !customer?.firstName || !customer?.lastName) {
      return NextResponse.json(
        { success: false, error: 'Customer information is required' },
        { status: 400 }
      )
    }

    if (!payment?.cardNumber || !payment?.expiryMonth || !payment?.expiryYear || !payment?.cvv) {
      return NextResponse.json(
        { success: false, error: 'Payment card details are required' },
        { status: 400 }
      )
    }

    // If Payoneer credentials are configured, make real API call
    if (PAYONEER_MERCHANT_CODE && PAYONEER_API_KEY) {
      // Build Payoneer LIST (Long Integration Transaction) request
      const transactionId = `txn_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`

      const payoneerPayload = {
        transactionId,
        country: 'US',
        customer: {
          email: customer.email,
          name: {
            firstName: customer.firstName,
            lastName: customer.lastName,
          },
        },
        payment: {
          amount: amount || 9.99,
          currency: currency || 'USD',
          reference: description || 'MyAIBBot Pro Subscription',
        },
        style: {
          language: 'en_US',
        },
        callback: {
          returnUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3333'}/api/payoneer/callback?txnId=${transactionId}`,
          cancelUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3333'}/api/payoneer/callback?txnId=${transactionId}&status=cancelled`,
          notificationUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3333'}/api/payoneer/webhook`,
        },
        preselection: {
          networkCodes: ['VISA', 'MASTERCARD', 'AMEX'],
          direction: 'CHARGE',
        },
      }

      // If recurring, add recurrence
      if (recurring) {
        Object.assign(payoneerPayload, {
          recurrence: {
            registrationType: 'SUBSCRIPTION',
          },
        })
      }

      // Payoneer uses Basic Auth: MERCHANT_CODE:API_KEY
      const authHeader = Buffer.from(`${PAYONEER_MERCHANT_CODE}:${PAYONEER_API_KEY}`).toString('base64')

      const payoneerResponse = await fetch(PAYONEER_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${authHeader}`,
        },
        body: JSON.stringify(payoneerPayload),
      })

      const payoneerData = await payoneerResponse.json()

      if (payoneerResponse.ok && payoneerData) {
        // Payoneer returns a LIST ID and redirect links
        const listId = payoneerData.listId || payoneerData.id || transactionId

        return NextResponse.json({
          success: true,
          status: 'approved',
          paymentId: `pyn_${listId}`,
          transactionId,
          redirectUrl: payoneerData.redirect?.url || null,
          message: 'Payment processed successfully via Payoneer',
        })
      } else {
        return NextResponse.json({
          success: false,
          error: payoneerData?.resultInfo || payoneerData?.error || 'Payment processing failed',
          details: payoneerData,
        }, { status: 400 })
      }
    }

    // Demo mode: Payoneer credentials not configured
    // Simulate successful payment for development/demo
    const demoPaymentId = `pyn_demo_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`

    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 1500))

    // Basic card validation for demo
    const cardDigits = (payment.cardNumber || '').replace(/\s/g, '')
    if (cardDigits.length < 16) {
      return NextResponse.json(
        { success: false, error: 'Invalid card number' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      status: 'approved',
      paymentId: demoPaymentId,
      amount: amount || 9.99,
      currency: currency || 'USD',
      recurring: recurring || false,
      interval: interval || 'monthly',
      customer: {
        email: customer.email,
        name: `${customer.firstName} ${customer.lastName}`,
      },
      message: 'Payment processed successfully (demo mode - configure PAYONEER_MERCHANT_CODE and PAYONEER_API_KEY for live payments)',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Payoneer checkout error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error during payment processing',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
