import Stripe from "stripe";
import * as Yup from 'yup';
import 'dotenv/config';
import https from 'https';

// Configuração simplificada e funcional da instância do Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2023-08-16',
    httpAgent: new https.Agent({
        keepAlive: true,
        maxSockets: 25,
        rejectUnauthorized: process.env.NODE_ENV === 'production' // Só verifica certificado em produção
    }),
    timeout: 20000, // Timeout de 20 segundos
    maxNetworkRetries: 2 // Tentativas de reconexão
});

const calculateOrderAmount = (items) => {
    const total = items.reduce((acc, current) => {
        return current.price * current.quantity + acc;
    }, 0);

    return total;
};

class CreatePaymentIntentController {
    async store(request, response) {
        const schema = Yup.object().shape({
            products: Yup.array()
                .required()
                .of(
                    Yup.object().shape({
                        id: Yup.number().required(),
                        quantity: Yup.number().required(),
                        price: Yup.number().required(),
                    }),
                ),
        });

        try {
            schema.validateSync(request.body, { abortEarly: false });
        } catch (err) {
            return response.status(400).json({ error: err.errors });
        }

        const { products } = request.body;

        const amount = calculateOrderAmount(products);

        try {
            const paymentIntent = await stripe.paymentIntents.create({
                amount,
                currency: 'brl',
                automatic_payment_methods: {
                    enabled: true,
                },
            });

            return response.json({
                clientSecret: paymentIntent.client_secret,
                dpmCheckerLink: `https://dashboard.stripe.com/settings/payment_methods/review?transaction_id=${paymentIntent.id}`,
            });

        } catch (error) {
            console.error('Erro no Stripe:', {
                message: error.message,
                type: error.type,
                statusCode: error.statusCode
            });

            return response.status(500).json({
                error: 'Erro ao criar intenção de pagamento',
                details: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

export default new CreatePaymentIntentController();





/* import Stripe from "stripe";
import * as Yup from 'yup';
import 'dotenv/config';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const calculateOrderAmount = (items) => {
    const total = items.reduce((acc, current) => {
        return current.price * current.quantity + acc;
    }, 0);

    return total * 100;
};

class CreatePaymentIntentController {
    async store(request, response) {
        const schema = Yup.object().shape({
            products: Yup.array()
                .required()
                .of(
                    Yup.object().shape({
                        id: Yup.number().required(),
                        quantity: Yup.number().required(),
                        price: Yup.number().required(),
                    }),
                ),
        });

        try {
            schema.validateSync(request.body, { abortEarly: false });
        } catch (err) {
            return response.status(400).json({ error: err.errors });
        }

        const { products } = request.body;

        const amount = calculateOrderAmount(products);

        const paymentIntent = await stripe.paymentIntents.create({ 
            amount, 
            currency: 'brl', 
            automatic_payment_methods: {
                 enabled: true, 
                }, 
            });
        
        response.json({
            clientSecret: paymentIntent.client_secret,
            dpmCheckerLink: `https://dashboard.stripe.com/settings/payment_methods/review?transaction_id=${paymentIntent.id}`,
        });
    }
}

export default new CreatePaymentIntentController(); */