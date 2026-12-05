#include "../../include/services/nombres_publicos_client.hpp"

#include <curl/curl.h>
#include <nlohmann/json.hpp>

#include <cstdlib>
#include <iostream>
#include <set>
#include <sstream>
#include <stdexcept>
#include <utility>

using json = nlohmann::json;

namespace {

constexpr long kTimeoutPorDefectoMs = 1500;

std::string envOr(const char* nombre, const std::string& porDefecto) {
    const char* valor = std::getenv(nombre);
    if (valor == nullptr || std::string(valor).empty()) {
        return porDefecto;
    }
    return valor;
}

std::size_t acumularCuerpo(void* datos, std::size_t tamano, std::size_t cantidad,
                           void* destino) {
    const std::size_t total = tamano * cantidad;
    static_cast<std::string*>(destino)->append(static_cast<char*>(datos), total);
    return total;
}

} // namespace

std::string urlDeNombresPublicos(const std::string& baseUrl, const std::vector<int>& ids) {
    std::string base = baseUrl;
    while (!base.empty() && base.back() == '/') {
        base.pop_back();
    }
    std::ostringstream url;
    url << base << "/internal/usuarios/nombres-publicos?ids=";
    for (std::size_t i = 0; i < ids.size(); ++i) {
        url << (i == 0 ? "" : ",") << ids[i];
    }
    return url.str();
}

std::unordered_map<int, std::string> parsearNombresPublicos(const std::string& cuerpo) {
    const json datos = json::parse(cuerpo);  // lanza json::parse_error
    if (!datos.is_object() || !datos.contains("usuarios") ||
        !datos.at("usuarios").is_array()) {
        throw std::runtime_error("el auth-service no devolvió una lista de usuarios");
    }
    std::unordered_map<int, std::string> nombres;
    for (const auto& fila : datos.at("usuarios")) {
        if (!fila.is_object() || !fila.contains("id") || !fila.at("id").is_number_integer() ||
            !fila.contains("name") || !fila.at("name").is_string()) {
            continue;
        }
        const auto nombre = fila.at("name").get<std::string>();
        if (!nombre.empty()) {
            nombres[fila.at("id").get<int>()] = nombre;
        }
    }
    return nombres;
}

void ponerAutores(std::vector<Avistamiento>& avistamientos, INombresPublicos* cliente) {
    std::set<int> ids;
    for (const auto& avistamiento : avistamientos) {
        if (avistamiento.getCreadoPor()) {
            ids.insert(*avistamiento.getCreadoPor());
        }
    }
    if (cliente == nullptr || ids.empty()) {
        return;
    }
    const auto nombres = cliente->nombres(std::vector<int>(ids.begin(), ids.end()));
    for (auto& avistamiento : avistamientos) {
        const auto autor = avistamiento.getCreadoPor();
        if (!autor) {
            continue;
        }
        const auto encontrado = nombres.find(*autor);
        if (encontrado != nombres.end()) {
            avistamiento.setAutorNombre(encontrado->second);
        }
    }
}

NombresPublicosClient::NombresPublicosClient()
    : baseUrl(envOr("AUTH_SERVICE_URL", "http://auth-service:8081")),
      timeoutMs(kTimeoutPorDefectoMs) {}

NombresPublicosClient::NombresPublicosClient(std::string baseUrl, long timeoutMs)
    : baseUrl(std::move(baseUrl)), timeoutMs(timeoutMs) {}

std::unordered_map<int, std::string> NombresPublicosClient::nombres(
    const std::vector<int>& ids) {
    if (ids.empty()) {
        return {};
    }
    CURL* curl = curl_easy_init();
    if (curl == nullptr) {
        return {};
    }

    const std::string url = urlDeNombresPublicos(baseUrl, ids);
    std::string cuerpo;
    long codigo = 0;
    struct curl_slist* cabeceras = curl_slist_append(nullptr, "Accept: application/json");

    curl_easy_setopt(curl, CURLOPT_URL, url.c_str());
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, cabeceras);
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, acumularCuerpo);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &cuerpo);
    curl_easy_setopt(curl, CURLOPT_TIMEOUT_MS, timeoutMs);
    curl_easy_setopt(curl, CURLOPT_CONNECTTIMEOUT_MS, timeoutMs);
    curl_easy_setopt(curl, CURLOPT_FOLLOWLOCATION, 0L);
    curl_easy_setopt(curl, CURLOPT_NOSIGNAL, 1L);

    const CURLcode resultado = curl_easy_perform(curl);
    curl_easy_getinfo(curl, CURLINFO_RESPONSE_CODE, &codigo);
    curl_slist_free_all(cabeceras);
    curl_easy_cleanup(curl);

    if (resultado != CURLE_OK || codigo != 200) {
        std::cerr << "[nombres-publicos] auth-service no disponible: "
                  << (resultado != CURLE_OK ? curl_easy_strerror(resultado)
                                            : "HTTP " + std::to_string(codigo))
                  << std::endl;
        return {};
    }
    try {
        return parsearNombresPublicos(cuerpo);
    } catch (const std::exception& error) {
        std::cerr << "[nombres-publicos] respuesta ilegible: " << error.what() << std::endl;
        return {};
    }
}
