

class Customer():
    @staticmethod
    def create(address, shipping, name, email, phone):
        pass
    @staticmethod
    def modiy(id, address, shipping, name, email, phone):
        pass
    @staticmethod
    def retrieve(id):
        return {'id':id, 'name':'dummy customer', 'email':'dummy@yahoo.fr'}
    @staticmethod
    def list():
        return []
    
class Price():
    @staticmethod
    def create(recurring, currency, nickname, active, product, unit_amount_decimal):
        return {'id':'dummy_price', 'nickname':'dummy price'}
    @staticmethod
    def modiy(id, nickname, active):
        pass
    @staticmethod
    def retrieve(id):
        return {'id':id, 'nickname':'dummy price'}
    @staticmethod
    def list(active):
        return [{'id':'dummy_price', 'nickname':'dummy price'}]

class Product():
    @staticmethod
    def create(id, default_price, name, description, images, active):
        pass
    @staticmethod
    def modiy(id, default_price, name, description, images, active):
        pass
    @staticmethod
    def retrieve(id):
        return {'id':id, 'name':'dummy product'}
    @staticmethod
    def list():
        return []
        
class checkout():
   class Session():
        @staticmethod
        def create(
                success_url,
                cancel_url,
                mode,
                customer,
                customer_email,
                customer_creation,
                automatic_tax,
                shipping_address_collection,
                line_items
            ):
           return {'url':'dummy stripe checkout url'}
  
        @staticmethod
        def retrieve(id):
            return {'id':id, 'customer':'dummy order customer'}
        @staticmethod
        def list():
            return []
