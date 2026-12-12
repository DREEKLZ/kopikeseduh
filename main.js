/* Kopi Keseduh - keranjang sederhana + pengiriman event ke Google Analytics 4 */
var WA_NUMBER = '6281234567890'; // GANTI dengan nomor WhatsApp Anda (awali 62, tanpa + dan tanpa spasi)

var PRODUCTS = {
  'FLR-05': {name:'Arabika Flores', price:85000, img:'assets/arabika-flores.jpg', brand:'Kopi Keseduh', cat:'Biji utuh'},
  'GYO-03': {name:'Gayo Wine Process', price:110000, img:'assets/gayo-wine.jpg', brand:'Kopi Keseduh', cat:'Biji utuh'},
  'HBL-06': {name:'House Blend Keseduh', price:65000, img:'assets/house-blend.jpg', brand:'Kopi Keseduh', cat:'Bubuk'},
  'TMR-04': {name:'Temanggung Robusta', price:55000, img:'assets/temanggung-robusta.jpg', brand:'Kopi Keseduh', cat:'Bubuk'}
};

function rupiah(n){ return 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.'); }

function track(name, params){
  try{ if(typeof gtag === 'function'){ gtag('event', name, params || {}); } }catch(e){}
}
function getCart(){ try{ return JSON.parse(localStorage.getItem('keseduh_cart')||'{}'); }catch(e){ return {}; } }
function saveCart(c){ try{ localStorage.setItem('keseduh_cart', JSON.stringify(c)); }catch(e){} updateBadge(); }
function cartCount(){ var c=getCart(),n=0; for(var k in c) n+=c[k]; return n; }
function cartTotal(){ var c=getCart(),t=0; for(var k in c){ if(PRODUCTS[k]) t+=PRODUCTS[k].price*c[k]; } return t; }
function gaItems(c){ var a=[]; for(var k in c){ if(PRODUCTS[k]) a.push({item_id:k,item_name:PRODUCTS[k].name,item_brand:PRODUCTS[k].brand,item_category:PRODUCTS[k].cat,price:PRODUCTS[k].price,quantity:c[k]}); } return a; }
function updateBadge(){ var b=document.getElementById('cart-count'); if(b) b.textContent = cartCount(); }
function toast(msg){ var t=document.getElementById('toast'); if(!t) return; t.textContent=msg; t.classList.add('show'); setTimeout(function(){t.classList.remove('show');},1800); }

document.addEventListener('DOMContentLoaded', function(){
  updateBadge();
  var burger=document.getElementById('burger'), menu=document.getElementById('menu');
  if(burger) burger.addEventListener('click', function(){ menu.classList.toggle('open'); });

  /* ---- Katalog: tambah ke keranjang ---- */
  document.querySelectorAll('[data-add]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var id=btn.getAttribute('data-add'), p=PRODUCTS[id], c=getCart();
      c[id]=(c[id]||0)+1; saveCart(c);
      toast(p.name + ' masuk keranjang');
      track('add_to_cart',{currency:'IDR', value:p.price, items:[{item_id:id,item_name:p.name,item_brand:p.brand,item_category:p.cat,price:p.price,quantity:1}]});
    });
  });

  /* ---- Halaman Pesan ---- */
  var list=document.getElementById('cart-list');
  if(list){
    var started=false;
    function render(){
      var c=getCart(), ids=Object.keys(c).filter(function(k){return PRODUCTS[k]&&c[k]>0;}), html='';
      document.getElementById('form-panel').style.display = ids.length ? '' : 'none';
      if(!ids.length){
        list.innerHTML='<div class="empty"><p>Keranjang masih kosong.</p><a class="btn" href="produk.html">Pilih kopi dulu</a></div>';
        document.getElementById('total-row').style.display='none'; return;
      }
      ids.forEach(function(id){ var p=PRODUCTS[id];
        html+='<div class="cart-row"><img src="'+p.img+'" alt="'+p.name+'"><div><b>'+p.name+'</b><small>'+rupiah(p.price)+' / 200 g</small>'+
        '<div class="qty"><button data-dec="'+id+'" aria-label="Kurangi">−</button><span>'+c[id]+'</span><button data-inc="'+id+'" aria-label="Tambah">+</button>'+
        ' <button class="rm" data-rm="'+id+'">hapus</button></div></div><b>'+rupiah(p.price*c[id])+'</b></div>';
      });
      list.innerHTML=html;
      document.getElementById('total-row').style.display='';
      document.getElementById('total').textContent=rupiah(cartTotal());
      if(!started){ started=true; track('begin_checkout',{currency:'IDR',value:cartTotal(),items:gaItems(c)}); }
    }
    list.addEventListener('click', function(e){
      var t=e.target, c=getCart(), id;
      if(id=t.getAttribute('data-inc')) c[id]++;
      else if(id=t.getAttribute('data-dec')) c[id]=Math.max(1,c[id]-1);
      else if(id=t.getAttribute('data-rm')) delete c[id];
      else return;
      saveCart(c); render();
    });
    render();

    var form=document.getElementById('order-form');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var ok=true;
      ['nama','hp','alamat'].forEach(function(f){
        var el=form.elements[f], er=document.getElementById('err-'+f);
        var bad=!el.value.trim() || (f==='hp' && !/^[0-9+\-\s]{9,16}$/.test(el.value.trim()));
        er.style.display=bad?'block':'none'; if(bad) ok=false;
      });
      if(!ok) return;
      var c=getCart(), total=cartTotal(), items=gaItems(c);
      var order={id:'KSD-'+Date.now().toString().slice(-8), nama:form.elements.nama.value.trim(), hp:form.elements.hp.value.trim(),
        alamat:form.elements.alamat.value.trim(), catatan:form.elements.catatan.value.trim(), total:total, items:items};
      try{ sessionStorage.setItem('keseduh_order', JSON.stringify(order)); }catch(e){}
      var went=false;
      function go(){ if(went) return; went=true; localStorage.removeItem('keseduh_cart'); window.location.href='terima-kasih.html'; }
      /* custom event untuk tindakan utama pengunjung */
      track('kirim_pesanan',{currency:'IDR', value:total, jumlah_produk:items.length, order_id:order.id, event_callback:go});
      setTimeout(go, 700); /* cadangan bila GA diblokir */
    });
  }

  /* ---- Halaman Terima kasih ---- */
  var box=document.getElementById('order-box');
  if(box){
    var o=null; try{ o=JSON.parse(sessionStorage.getItem('keseduh_order')||'null'); }catch(e){}
    if(o){
      var rows=o.items.map(function(i){return '<li><span>'+i.item_name+' × '+i.quantity+'</span><b>'+rupiah(i.price*i.quantity)+'</b></li>';}).join('');
      box.innerHTML='<h3>Ringkasan pesanan '+o.id+'</h3><ul class="specs">'+rows+'<li><span>Total</span><b>'+rupiah(o.total)+'</b></li></ul>'+
        '<p>Atas nama <b style="color:#efe3cc">'+o.nama+'</b>, dikirim ke '+o.alamat+'.</p>';
      var msg='Halo Kopi Keseduh, saya '+o.nama+' ingin konfirmasi pesanan '+o.id+':\n'+
        o.items.map(function(i){return '- '+i.item_name+' x'+i.quantity;}).join('\n')+'\nTotal: '+rupiah(o.total);
      var wa=document.getElementById('wa-link'); if(wa) wa.href='https://wa.me/'+WA_NUMBER+'?text='+encodeURIComponent(msg);
    } else {
      box.innerHTML='<p>Belum ada pesanan pada sesi ini. Silakan pilih kopi di <a href="produk.html">katalog</a>.</p>';
    }
  }
});
