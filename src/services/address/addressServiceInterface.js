/**
 * Address Service Interface
 * Defines contract for Address Book CRUD operations.
 */

export class AddressServiceInterface {
  /**
   * Fetch all saved addresses for a customer.
   * @param {string} uid - Customer unique identifier
   * @returns {Promise<{ success: boolean, addresses: Array }>}
   */
  async getAddresses(uid) {
    throw new Error('Method not implemented.');
  }

  /**
   * Add a new address to customer address book (max 10 addresses).
   * @param {string} uid - Customer unique identifier
   * @param {object} addressData - { label, flat, floor, building, landmark, lat, lng, formattedAddress, pincode, receiverName, receiverPhone, isDefault }
   * @returns {Promise<{ success: boolean, address?: object, error?: string }>}
   */
  async addAddress(uid, addressData) {
    throw new Error('Method not implemented.');
  }

  /**
   * Update an existing address.
   * @param {string} uid - Customer unique identifier
   * @param {string} addressId - Address record ID
   * @param {object} updates - Address fields to update
   */
  async updateAddress(uid, addressId, updates) {
    throw new Error('Method not implemented.');
  }

  /**
   * Delete an address from customer address book.
   * @param {string} uid - Customer unique identifier
   * @param {string} addressId - Address record ID
   */
  async deleteAddress(uid, addressId) {
    throw new Error('Method not implemented.');
  }

  /**
   * Set an address as the default delivery address.
   * @param {string} uid - Customer unique identifier
   * @param {string} addressId - Address record ID
   */
  async setDefaultAddress(uid, addressId) {
    throw new Error('Method not implemented.');
  }

  /**
   * Fetch the default address for a customer.
   * @param {string} uid - Customer unique identifier
   * @returns {Promise<{ success: boolean, address?: object }>}
   */
  async getDefaultAddress(uid) {
    throw new Error('Method not implemented.');
  }
}

export default AddressServiceInterface;

