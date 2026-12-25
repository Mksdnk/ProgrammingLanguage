#include "parser.h"

#include <algorithm>
#include <stdexcept>
#include <string>
#include <utility>

namespace parser {
namespace {

using lexer::Token;
using lexer::TokenType;

bool isBuiltinType(std::string_view lexeme) {
    return lexeme == "int" || lexeme == "float" || lexeme == "bool" ||
           lexeme == "char" || lexeme == "string";
}

bool isLiteral(TokenType type) {
    return type == TokenType::IntegerLiteral || type == TokenType::FloatLiteral ||
           type == TokenType::BooleanLiteral || type == TokenType::CharLiteral ||
           type == TokenType::StringLiteral;
}

bool isLvalue(const Node& node) {
    const Node* base = &node;
    while (base->kind == NodeKind::Index) {
        base = &base->children.front();
    }
    return base->kind == NodeKind::Identifier;
}

} // namespace

Parser::Parser(std::string_view source) : lexer_(source) {}

Node Parser::parse() {
    Node program{NodeKind::Program, {}, {}};
    while (peek().type != TokenType::End) {
        program.children.push_back(parseDeclaration());
    }
    return program;
}

const Token& Parser::peek(std::size_t offset) {
    while (tokens_.size() <= offset) {
        tokens_.push_back(lexer_.next());
    }
    return tokens_[offset];
}

Token Parser::take() {
    peek();
    Token token = std::move(tokens_.front());
    tokens_.pop_front();
    return token;
}

bool Parser::at(std::string_view lexeme) {
    return peek().lexeme == lexeme;
}

bool Parser::match(std::string_view lexeme) {
    if (!at(lexeme)) {
        return false;
    }
    take();
    return true;
}

Token Parser::expect(std::string_view lexeme) {
    if (!at(lexeme)) {
        fail("ожидалось '" + std::string(lexeme) + "'");
    }
    return take();
}

Token Parser::expectIdentifier() {
    if (peek().type != TokenType::Identifier) {
        fail("ожидался идентификатор");
    }
    return take();
}

void Parser::fail(std::string_view message) {
    const auto& token = peek();
    const auto found = token.type == TokenType::End ? "конец ввода" : "'" + token.lexeme + "'";
    throw std::runtime_error(std::to_string(token.line) + ":" + std::to_string(token.column) +
                             ": " + std::string(message) + ", получено " + found);
}

bool Parser::startsVariable() {
    if (peek().type == TokenType::Identifier) {
        return peek(1).type == TokenType::Identifier ||
               (peek(1).lexeme == "[" && peek(2).lexeme == "]");
    }
    return isBuiltinType(peek().lexeme);
}

Node Parser::parseDeclaration() {
    if (at("typedef")) {
        return parseTypeAlias();
    }

    const bool isVoid = at("void");
    Node type = isVoid ? Node{NodeKind::Type, take(), {}} : parseType();
    auto name = expectIdentifier();
    if (isVoid || at("(")) {
        return parseFunction(std::move(type), std::move(name));
    }

    auto variable = parseVariable(std::move(type), std::move(name));
    expect(";");
    return variable;
}

Node Parser::parseTypeAlias() {
    expect("typedef");
    auto type = parseType();
    Node alias{NodeKind::TypeAlias, expectIdentifier(), {}};
    alias.children.push_back(std::move(type));
    expect(";");
    return alias;
}

Node Parser::parseType() {
    if (peek().type != TokenType::Identifier && !isBuiltinType(peek().lexeme)) {
        fail("ожидался тип");
    }

    Node type{NodeKind::Type, take(), {}};
    while (at("[")) {
        Node array{NodeKind::ArrayType, take(), {}};
        expect("]");
        array.children.push_back(std::move(type));
        type = std::move(array);
    }
    return type;
}

Node Parser::parseFunction(Node type, Token name) {
    Node function{NodeKind::Function, expect("("), {}};
    Node head{NodeKind::FunctionHead, std::move(name), {}};
    head.children.push_back(std::move(type));
    if (!at(")")) {
        do {
            auto parameterType = parseType();
            Node parameter{NodeKind::Parameter, expectIdentifier(), {}};
            parameter.children.push_back(std::move(parameterType));
            head.children.push_back(std::move(parameter));
        } while (match(","));
    }
    expect(")");
    function.children.push_back(std::move(head));
    function.children.push_back(parseBlock());
    return function;
}

Node Parser::parseVariable() {
    auto type = parseType();
    return parseVariable(std::move(type), expectIdentifier());
}

Node Parser::parseVariable(Node type, Token name) {
    Node variable{NodeKind::Variable, std::move(name), {}};
    variable.children.push_back(std::move(type));
    if (match("=")) {
        variable.children.push_back(parseAssignment());
    }
    return variable;
}

Node Parser::parseBlock() {
    Node block{NodeKind::Block, expect("{"), {}};
    while (!at("}") && peek().type != TokenType::End) {
        block.children.push_back(parseStatement());
    }
    expect("}");
    return block;
}

Node Parser::parseStatement() {
    if (at("{")) {
        return parseBlock();
    }
    if (at("typedef")) {
        return parseTypeAlias();
    }
    if (at("if")) {
        return parseIf();
    }
    if (at("while")) {
        return parseWhile();
    }
    if (at("for")) {
        return parseFor();
    }
    if (at("return")) {
        return parseReturn();
    }
    if (at("read")) {
        return parseRead();
    }
    if (at("print")) {
        return parsePrint();
    }
    if (at("break") || at("continue")) {
        const auto kind = at("break") ? NodeKind::Break : NodeKind::Continue;
        Node statement{kind, take(), {}};
        expect(";");
        return statement;
    }
    if (at(";")) {
        return {NodeKind::EmptyStatement, take(), {}};
    }
    if (startsVariable()) {
        auto variable = parseVariable();
        expect(";");
        return variable;
    }

    Node statement{NodeKind::ExpressionStatement, peek(), {}};
    statement.children.push_back(parseExpression());
    expect(";");
    return statement;
}

Node Parser::parseIf() {
    Node statement{NodeKind::If, expect("if"), {}};
    expect("(");
    statement.children.push_back(parseExpression());
    expect(")");
    statement.children.push_back(parseBlock());
    if (match("else")) {
        statement.children.push_back(at("if") ? parseIf() : parseBlock());
    }
    return statement;
}

Node Parser::parseWhile() {
    Node statement{NodeKind::While, expect("while"), {}};
    expect("(");
    statement.children.push_back(parseExpression());
    expect(")");
    statement.children.push_back(parseBlock());
    return statement;
}

Node Parser::parseFor() {
    Node statement{NodeKind::For, expect("for"), {}};
    expect("(");
    statement.children.push_back(startsVariable() ? parseVariable() : parseOptionalExpression(";"));
    expect(";");
    statement.children.push_back(parseOptionalExpression(";"));
    expect(";");
    statement.children.push_back(parseOptionalExpression(")"));
    expect(")");
    statement.children.push_back(parseBlock());
    return statement;
}

Node Parser::parseReturn() {
    Node statement{NodeKind::Return, expect("return"), {}};
    if (!at(";")) {
        statement.children.push_back(parseExpression());
    }
    expect(";");
    return statement;
}

Node Parser::parseRead() {
    Node statement{NodeKind::Read, expect("read"), {}};
    expect("(");
    do {
        statement.children.push_back(parseLvalue());
    } while (match(","));
    expect(")");
    expect(";");
    return statement;
}

Node Parser::parsePrint() {
    Node statement{NodeKind::Print, expect("print"), {}};
    expect("(");
    parseArguments(statement, ")");
    expect(";");
    return statement;
}

Node Parser::parseBinary(ParseOperand parseOperand,
                         std::initializer_list<std::string_view> operators) {
    auto left = (this->*parseOperand)();
    while (std::find(operators.begin(), operators.end(), peek().lexeme) != operators.end()) {
        Node node{NodeKind::Binary, take(), {}};
        node.children.push_back(std::move(left));
        node.children.push_back((this->*parseOperand)());
        left = std::move(node);
    }
    return left;
}

Node Parser::parseOptionalExpression(std::string_view closing) {
    if (at(closing)) {
        const auto& token = peek();
        return {NodeKind::Missing, {TokenType::End, {}, token.line, token.column}, {}};
    }
    return parseExpression();
}

Node Parser::parseExpression() {
    return parseBinary(&Parser::parseAssignment, {","});
}

Node Parser::parseAssignment() {
    auto left = parseLogicalOr();
    if (!at("=")) {
        return left;
    }
    if (!isLvalue(left)) {
        fail("слева от '=' ожидается имя переменной или элемент массива");
    }

    Node node{NodeKind::Assignment, take(), {}};
    node.children.push_back(std::move(left));
    node.children.push_back(parseAssignment());
    return node;
}

Node Parser::parseLogicalOr() {
    return parseBinary(&Parser::parseLogicalAnd, {"||"});
}

Node Parser::parseLogicalAnd() {
    return parseBinary(&Parser::parseBitwiseOr, {"&&"});
}

Node Parser::parseBitwiseOr() {
    return parseBinary(&Parser::parseBitwiseXor, {"|"});
}

Node Parser::parseBitwiseXor() {
    return parseBinary(&Parser::parseBitwiseAnd, {"^"});
}

Node Parser::parseBitwiseAnd() {
    return parseBinary(&Parser::parseEquality, {"&"});
}

Node Parser::parseEquality() {
    return parseBinary(&Parser::parseRelational, {"==", "!="});
}

Node Parser::parseRelational() {
    return parseBinary(&Parser::parseShift, {"<", "<=", ">", ">="});
}

Node Parser::parseShift() {
    return parseBinary(&Parser::parseAdditive, {"<<", ">>"});
}

Node Parser::parseAdditive() {
    return parseBinary(&Parser::parseMultiplicative, {"+", "-"});
}

Node Parser::parseMultiplicative() {
    return parseBinary(&Parser::parseUnary, {"*", "/", "%"});
}

Node Parser::parseUnary() {
    if (at("cast")) {
        return parseCast();
    }
    if (at("+") || at("-") || at("!") || at("~")) {
        Node node{NodeKind::Unary, take(), {}};
        node.children.push_back(parseUnary());
        return node;
    }
    return parsePostfix();
}

Node Parser::parseCast() {
    Node node{NodeKind::Cast, expect("cast"), {}};
    expect("(");
    node.children.push_back(parseType());
    expect(",");
    node.children.push_back(parseAssignment());
    expect(")");
    return node;
}

Node Parser::parsePostfix() {
    auto node = parsePrimary();
    while (at("[") || at("(")) {
        if (at("[")) {
            node = parseIndex(std::move(node));
        } else {
            Node call{NodeKind::Call, take(), {}};
            call.children.push_back(std::move(node));
            parseArguments(call, ")");
            node = std::move(call);
        }
    }
    return node;
}

Node Parser::parsePrimary() {
    if (peek().type == TokenType::Identifier) {
        return {NodeKind::Identifier, take(), {}};
    }
    if (isLiteral(peek().type)) {
        return {NodeKind::Literal, take(), {}};
    }
    if (at("[")) {
        Node array{NodeKind::ArrayLiteral, take(), {}};
        parseArguments(array, "]");
        return array;
    }
    if (at("(")) {
        Node group{NodeKind::Group, take(), {}};
        group.children.push_back(parseExpression());
        expect(")");
        return group;
    }
    fail("ожидалось выражение");
}

Node Parser::parseLvalue() {
    Node node{NodeKind::Identifier, expectIdentifier(), {}};
    while (at("[")) {
        node = parseIndex(std::move(node));
    }
    return node;
}

Node Parser::parseIndex(Node base) {
    Node node{NodeKind::Index, expect("["), {}};
    node.children.push_back(std::move(base));
    node.children.push_back(parseExpression());
    expect("]");
    return node;
}

void Parser::parseArguments(Node& node, std::string_view closing) {
    if (!at(closing)) {
        do {
            node.children.push_back(parseAssignment());
        } while (match(","));
    }
    expect(closing);
}

} // namespace parser
