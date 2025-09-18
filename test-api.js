const crypto = require('crypto');

// Test TokoVoucher API
async function testTokoVoucherAPI() {
  const memberCode = 'YOUR_MEMBER_CODE'; // Replace with actual member code
  const secretKey = 'YOUR_SECRET_KEY'; // Replace with actual secret key
  
  // Generate signature
  const data = `${memberCode}:${secretKey}`;
  const signature = crypto.createHash('md5').update(data).digest('hex');
  
  console.log('Testing TokoVoucher API...');
  console.log('Member Code:', memberCode);
  console.log('Signature:', signature);
  
  try {
    // Test categories endpoint
    console.log('\n1. Testing categories endpoint...');
    const categoriesUrl = `https://api.tokovoucher.net/member/produk/category/list?member_code=${memberCode}&signature=${signature}`;
    console.log('URL:', categoriesUrl);
    
    const categoriesResponse = await fetch(categoriesUrl);
    const categoriesData = await categoriesResponse.json();
    console.log('Categories Response:', JSON.stringify(categoriesData, null, 2));
    
    if (categoriesData.status === 1 && categoriesData.data && categoriesData.data.length > 0) {
      // Test operators endpoint with first category
      const firstCategory = categoriesData.data[0];
      console.log('\n2. Testing operators endpoint with category:', firstCategory.nama);
      
      const operatorsUrl = `https://api.tokovoucher.net/member/produk/operator/list?member_code=${memberCode}&signature=${signature}&id=${firstCategory.id}`;
      console.log('URL:', operatorsUrl);
      
      const operatorsResponse = await fetch(operatorsUrl);
      const operatorsData = await operatorsResponse.json();
      console.log('Operators Response:', JSON.stringify(operatorsData, null, 2));
    }
    
  } catch (error) {
    console.error('Error testing API:', error);
  }
}

// Run the test
testTokoVoucherAPI();
