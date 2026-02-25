import { NextRequest, NextResponse } from 'next/server'

/**
 * Payoneer Webhook Handler
 *
 * Receives payment status notifications from Payoneer.
 * Handles events: payment.charged, payment.refunded, subscription.cancelled, etc.
 *
 * Payoneer sends POST requests to this endpoint with payment status updates.
 * In production, you should verify the webhook signature.
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Log the webhook event for debugging
    console.log('Payoneer webhook received:', JSON.stringify(body, null, 2))

    const {
      transactionId,
      listId,
      statusCode,
      reasonCode,
      longId,
      entity,
    } = body

    // Handle different payment statuses
    // Payoneer status codes: charged, pending, declined, expired, canceled
    const status = statusCode?.toLowerCase() || entity?.status?.toLowerCase() || ''

    switch (status) {
      case 'charged':
      case 'paid':
      case 'approved':
        // Payment successful - subscription should be activated
        // In production: update your database, send confirmation email
        console.log(`Payment successful for transaction: ${transactionId || longId}`)
        break

      case 'pending':
        // Payment is pending - might need manual review
        console.log(`Payment pending for transaction: ${transactionId || longId}`)
        break

      case 'declined':
      case 'failed':
        // Payment failed
        console.log(`Payment declined for transaction: ${transactionId || longId}, reason: ${reasonCode}`)
        break

      case 'canceled':
      case 'cancelled':
        // Subscription cancelled
        console.log(`Subscription cancelled for transaction: ${transactionId || longId}`)
        break

      case 'refunded':
        // Payment refunded
        console.log(`Payment refunded for transaction: ${transactionId || longId}`)
        break

      default:
        console.log(`Unknown webhook status: ${status} for transaction: ${transactionId || longId}`)
    }

    // Always respond 200 to acknowledge receipt
    return NextResponse.json({
      received: true,
      transactionId: transactionId || longId || listId,
      processedStatus: status,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Webhook processing error:', error)
    // Still return 200 to prevent Payoneer from retrying
    return NextResponse.json(
      {
        received: true,
        error: 'Failed to process webhook',
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    )
  }
}

// Payoneer may also send GET requests for webhook verification
export async function GET() {
  return NextResponse.json({
    status: 'active',
    service: 'MyAIBBot Payoneer Webhook',
    timestamp: new Date().toISOString(),
  })
}
