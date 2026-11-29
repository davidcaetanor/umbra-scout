package dev.davidcaetano.umbra_api.usuario.mapper;

import dev.davidcaetano.umbra_api.usuario.dto.response.UsuarioResponse;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface UsuarioMapper {

    @Mapping(target = "temSenha", expression = "java(usuario.temSenha())")
    UsuarioResponse paraResponse(UsuarioEntity usuario);
}
