# Ana sayfa vitrin içerikleri

`home-highlights.json` dosyasındaki `shorts` ve `reviews` listelerini düzenleyin. Listeler boşken ürün fotoğrafları vitrinde görünür ve yorum alanı boş durum mesajı gösterir.

## Kısa videolar

Her kayıt için `product_id`, `video_url` ve isteğe bağlı `title`, `poster` alanlarını kullanın. Video bağlantısı tarayıcıdan erişilebilir bir video dosyasına gitmelidir. Birden fazla kayıt sırasıyla gösterilir.

Örnek biçim

```json
{
  "shorts": [
    {"product_id": 123, "video_url": "videos/urun-123.mp4", "title": "Ürün adı", "poster": "images/urun-123.jpg"}
  ],
  "reviews": []
}
```

## Yorumlar

Yayımlamak için müşterinin paylaşılmasına izin verdiği gerçek yorumu kullanın. `name` alanına yalnızca yayımlanmasına izin verilen görünen adı yazın. `rating` 1–5 arası tam sayı, `approved` yayına onay ve `featured` öne çıkarma seçimidir. Yalnızca `approved: true` kayıtları gösterilir. En fazla altı yorum görünür.

```json
{
  "shorts": [],
  "reviews": [
    {"name": "Görünen ad", "rating": 5, "text": "Gerçek müşteri yorumu", "approved": false, "featured": true}
  ]
}
```
