<?php

namespace App\Mail\Transport;

use Illuminate\Support\Facades\Http;
use RuntimeException;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\AbstractTransport;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\MessageConverter;

class BrevoApiTransport extends AbstractTransport
{
    public function __construct(
        private readonly string $apiKey,
        private readonly string $endpoint = 'https://api.brevo.com/v3/smtp/email',
    ) {
        parent::__construct();
    }

    protected function doSend(SentMessage $message): void
    {
        if ($this->apiKey === '') {
            throw new RuntimeException('BREVO_API_KEY belum dikonfigurasi.');
        }

        $email = MessageConverter::toEmail($message->getOriginalMessage());
        $from = $email->getFrom()[0] ?? null;

        $payload = [
            'sender' => array_filter([
                'email' => $from?->getAddress() ?? config('mail.from.address'),
                'name' => $from?->getName() ?: config('mail.from.name'),
            ]),
            'to' => array_map(
                fn (Address $address) => array_filter([
                    'email' => $address->getAddress(),
                    'name' => $address->getName() ?: null,
                ]),
                $email->getTo(),
            ),
            'subject' => (string) $email->getSubject(),
        ];

        if ($email->getHtmlBody()) {
            $payload['htmlContent'] = (string) $email->getHtmlBody();
        }
        if ($email->getTextBody()) {
            $payload['textContent'] = (string) $email->getTextBody();
        }

        $response = Http::timeout(15)
            ->withHeaders([
                'api-key' => $this->apiKey,
                'accept' => 'application/json',
                'content-type' => 'application/json',
            ])
            ->post($this->endpoint, $payload);

        if ($response->failed()) {
            throw new RuntimeException('Brevo API error: '.$response->status().' '.$response->body());
        }
    }

    public function __toString(): string
    {
        return 'brevo';
    }
}
