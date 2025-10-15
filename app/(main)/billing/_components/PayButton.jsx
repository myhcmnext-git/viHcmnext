import React from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useUser } from '@/app/provider'
import { supabase } from '/services/supabaseClient'

function PayButton({ amount, credits }) {

    const { user } = useUser();

    const onPaymentSuccess = async () => {
        const { data, error } = await supabase
            .from('Users')
            .update({ credits: Number(user?.credits) + credits })
            .eq('email', user?.email)
            .select()

        if (error) {
            toast.error('Failed to update credits: ' + error.message)
        } else {
            toast.success('Credits updated successfully!');
            window.location.reload();
        }
    }

    return (
        <div>
            <Dialog>
                <DialogTrigger asChild>
                    <Button className="w-full">Purchase Credits</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Purchase Credits</DialogTitle>
                        <DialogDescription>
                            <div className="space-y-4">
                                <p>Amount: ${amount}</p>
                                <p>Credits: {credits}</p>
                                <p className="text-sm text-gray-600">
                                    Payment integration has been removed. Please contact support for credit purchases.
                                </p>
                                <Button 
                                    onClick={onPaymentSuccess}
                                    className="w-full"
                                    variant="outline"
                                >
                                    Simulate Payment (Demo)
                                </Button>
                            </div>
                        </DialogDescription>
                    </DialogHeader>
                </DialogContent>
            </Dialog>

        </div>
    )
}

export default PayButton