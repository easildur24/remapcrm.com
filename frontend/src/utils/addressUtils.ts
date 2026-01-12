export const getAddressTypeColor = (type: string) => {
  switch (type) {
    // New address types
    case 'House': return 'bg-green-100 text-green-800';
    case 'Condo': return 'bg-blue-100 text-blue-800';
    case 'Land': return 'bg-yellow-100 text-yellow-800';
  }
};
