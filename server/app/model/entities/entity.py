import json
class Entity:    
    id: str
    entity_name: str
    created: int
    @staticmethod
    def from_dico(dico):
        return Entity()
    def to_dico(self):
        return self.__dico__
    def from_json(jsn):
        return Entity()
    def to_json(self):
        json.dumps(self)
    
