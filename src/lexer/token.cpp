#include "token.h"

namespace lexer {

std::string_view tokenTypeName(TokenType type) {
    switch (type) {
        case TokenType::Keyword:
            return "Ключевое слово";
        case TokenType::Identifier:
            return "Идентификатор";
        case TokenType::IntegerLiteral:
            return "Целый литерал";
        case TokenType::FloatLiteral:
            return "Вещественный литерал";
        case TokenType::BooleanLiteral:
            return "Логический литерал";
        case TokenType::CharLiteral:
            return "Символьный литерал";
        case TokenType::StringLiteral:
            return "Строковый литерал";
        case TokenType::Operator:
            return "Оператор";
        case TokenType::Delimiter:
            return "Разделитель";
        case TokenType::End:
            return "Конец ввода";
    }

    return "Неизвестный тип токена";
}

} // namespace lexer
