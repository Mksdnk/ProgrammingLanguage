#pragma once

#include <cstddef>
#include <string>
#include <string_view>

namespace lexer {

enum class TokenType {
    Keyword,
    Identifier,
    IntegerLiteral,
    FloatLiteral,
    BooleanLiteral,
    CharLiteral,
    StringLiteral,
    Operator,
    Delimiter,
    End
};

struct Token {
    TokenType type = TokenType::End;
    std::string lexeme;

    std::size_t line = 1;
    std::size_t column = 1;
};

std::string_view tokenTypeName(TokenType type);

} // namespace lexer
